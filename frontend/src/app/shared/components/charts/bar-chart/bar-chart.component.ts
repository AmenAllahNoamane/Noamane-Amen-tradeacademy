import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, signal } from '@angular/core';
import { ChartData, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

import {
  CHART_PROVIDERS,
  ChartPoint,
  ChartTone,
  ChartUnit,
  ChartValueFormat,
  chartAnimation,
  chartPalette,
  chartScale,
  chartSummary,
  chartTooltip,
  formatChartValue,
  isChartEmpty,
} from '../../../charts/chart-theme';
import { ChartFrameComponent } from '../chart-frame/chart-frame.component';

/** Longueur maximale d'un libellé sur l'axe (le libellé complet reste dans l'info-bulle). */
const MAX_TICK_LENGTH = 26;

/**
 * Barres verticales ou horizontales.
 *   <app-bar-chart title="Demandes par statut" [data]="points" [tones]="['info', 'warning', 'success', 'error']" />
 *   <app-bar-chart title="Progression" [data]="points" [horizontal]="true" format="percent" [max]="100" />
 * @Input data, title, subtitle, loading, error, emptyMessage, horizontal, format, unit, tones, max.
 * @Output retry. En horizontal, la hauteur s'adapte au nombre de barres.
 */
@Component({
  selector: 'app-bar-chart',
  imports: [BaseChartDirective, ChartFrameComponent],
  providers: [CHART_PROVIDERS],
  template: `
    <app-chart-frame
      [title]="title"
      [subtitle]="subtitle"
      [loading]="loading"
      [error]="error"
      [empty]="empty"
      [emptyMessage]="emptyMessage"
      [height]="chartHeight"
      (retry)="retry.emit()"
      (visible)="inView.set(true)"
    >
      @if (inView()) {
        <div [style.height.px]="chartHeight">
          <canvas baseChart type="bar" [data]="chartData" [options]="chartOptions" role="img" [attr.aria-label]="summary"></canvas>
        </div>
      }
    </app-chart-frame>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarChartComponent implements OnChanges {
  @Input() data: ChartPoint[] = [];
  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
  @Input() loading = false;
  @Input() error = '';
  @Input() emptyMessage = 'Aucune donnée pour le moment.';
  /** true : barres horizontales (libellés longs, ex. titres de formations). */
  @Input() horizontal = false;
  @Input() format: ChartValueFormat = 'number';
  @Input() unit: ChartUnit | null = null;
  /** Teinte de chaque barre (répétée si moins de teintes que de barres). */
  @Input() tones: ChartTone[] = ['accent'];
  /** Valeur maximale de l'axe (ex. 100 pour des pourcentages) ; null = automatique. */
  @Input() max: number | null = null;
  /** Hauteur en vertical ; en horizontal elle est calculée (44 px par barre). */
  @Input() height = 260;

  @Output() readonly retry = new EventEmitter<void>();

  protected readonly inView = signal(false);
  protected empty = true;
  protected summary = '';
  protected chartHeight = 260;
  protected chartData: ChartData<'bar'> = { labels: [], datasets: [] };
  protected chartOptions: ChartOptions<'bar'> = {};

  ngOnChanges(): void {
    const palette = chartPalette();
    const colors = this.data.map((_, index) => palette.tones[this.tones[index % this.tones.length]]);
    const percent = this.format === 'percent';

    this.empty = isChartEmpty(this.data);
    this.summary = chartSummary(this.title, this.data, this.format, this.unit);
    this.chartHeight = this.horizontal ? Math.max(this.height, this.data.length * 44 + 32) : this.height;

    this.chartData = {
      labels: this.data.map((point) => point.label),
      datasets: [
        {
          data: this.data.map((point) => point.value),
          backgroundColor: colors,
          hoverBackgroundColor: colors,
          borderRadius: 4, // token radius-sm
          borderSkipped: false,
          maxBarThickness: this.horizontal ? 18 : 48,
          // Piste grise derrière chaque barre en horizontal (jusqu'au maximum), comme une jauge.
          ...(this.horizontal && this.max !== null ? { grouped: false } : {}),
        },
        ...(this.horizontal && this.max !== null
          ? [
              {
                data: this.data.map(() => this.max as number),
                backgroundColor: palette.track,
                hoverBackgroundColor: palette.track,
                borderRadius: 4,
                borderSkipped: false,
                maxBarThickness: 18,
                grouped: false,
                order: 1, // dessinée derrière la vraie barre (order plus grand = plus loin)
              },
            ]
          : []),
      ],
    };

    const valueScale = {
      ...chartScale(palette, { grid: true, percent }),
      beginAtZero: true,
      ...(this.max !== null ? { max: this.max } : {}),
    };
    const categoryScale = chartScale(palette, { grid: false });
    if (this.horizontal) {
      // Libellés longs coupés sur l'axe : « Psychologie et analyse fo… ».
      categoryScale.ticks = {
        ...categoryScale.ticks,
        color: palette.text,
        font: { family: palette.fontBody, size: 13 },
        callback: (_value: number | string, index: number) => truncate(this.data[index]?.label ?? ''),
      } as typeof categoryScale.ticks;
    }

    this.chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: this.horizontal ? 'y' : 'x',
      animation: chartAnimation(),
      scales: this.horizontal ? { x: valueScale, y: categoryScale } : { x: categoryScale, y: valueScale },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...chartTooltip<'bar'>(palette, (value) => formatChartValue(value, this.format, this.unit)),
          // La piste grise (2e série) n'a pas d'info-bulle.
          filter: (item) => item.datasetIndex === 0,
        },
      },
    };
  }
}

function truncate(label: string): string {
  return label.length > MAX_TICK_LENGTH ? `${label.slice(0, MAX_TICK_LENGTH - 1)}…` : label;
}
