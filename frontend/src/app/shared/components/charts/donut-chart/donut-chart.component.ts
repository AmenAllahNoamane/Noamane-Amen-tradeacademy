import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, signal } from '@angular/core';
import { ChartData, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

import {
  CHART_PROVIDERS,
  ChartPoint,
  ChartTone,
  ChartUnit,
  chartAnimation,
  chartPalette,
  chartSummary,
  chartTooltip,
  formatChartValue,
  isChartEmpty,
} from '../../../charts/chart-theme';
import { ChartFrameComponent } from '../chart-frame/chart-frame.component';

/** Ligne de la légende HTML : libellé, valeur, part et couleur. */
interface LegendItem {
  label: string;
  value: string;
  share: string;
  color: string;
}

/**
 * Anneau (répartition d'un total), ex. « Apprenants par niveau ».
 *   <app-donut-chart title="Apprenants par niveau" [data]="points" [tones]="['accent-light', 'info', 'success']" />
 * @Input data, title, subtitle, loading, error, emptyMessage, unit, tones (une teinte par part), centerLabel.
 * @Output retry. Le total est affiché au centre ; la légende est en HTML (lisible et accessible).
 */
@Component({
  selector: 'app-donut-chart',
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
      [height]="height"
      (retry)="retry.emit()"
      (visible)="inView.set(true)"
    >
      <div class="flex items-center gap-8 mobile:flex-col mobile:gap-5">
        <div class="relative shrink-0" [style.height.px]="height" [style.width.px]="height">
          @if (inView()) {
            <canvas baseChart type="doughnut" [data]="chartData" [options]="chartOptions" role="img" [attr.aria-label]="summary"></canvas>
          }
          <!-- Total au centre de l'anneau (décoratif : le total est aussi dans le résumé accessible). -->
          <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
            <span class="font-display text-stat-lg tabular-nums mobile:text-stat-lg-m">{{ total }}</span>
            <span class="font-mono text-caption uppercase text-text-muted">{{ centerLabel }}</span>
          </div>
        </div>

        <ul class="w-full space-y-3" aria-hidden="true">
          @for (item of legend; track item.label) {
            <li class="flex items-center gap-3 text-body-sm">
              <span class="h-2.5 w-2.5 shrink-0 rounded-full" [style.background-color]="item.color"></span>
              <span class="flex-1">{{ item.label }}</span>
              <span class="font-mono tabular-nums">{{ item.value }}</span>
              <span class="w-12 text-right font-mono text-caption tabular-nums text-text-muted">{{ item.share }}</span>
            </li>
          }
        </ul>
      </div>
    </app-chart-frame>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DonutChartComponent implements OnChanges {
  @Input() data: ChartPoint[] = [];
  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
  @Input() loading = false;
  @Input() error = '';
  @Input() emptyMessage = 'Aucune donnée à répartir pour le moment.';
  @Input() unit: ChartUnit | null = null;
  /** Teinte de chaque part, dans l'ordre des données. */
  @Input() tones: ChartTone[] = ['accent-light', 'info', 'success', 'warning', 'error'];
  /** Texte sous le total, au centre (ex. « apprenants »). */
  @Input() centerLabel = 'total';
  @Input() height = 220;

  @Output() readonly retry = new EventEmitter<void>();

  protected readonly inView = signal(false);
  protected empty = true;
  protected summary = '';
  protected total = '0';
  protected legend: LegendItem[] = [];
  protected chartData: ChartData<'doughnut'> = { labels: [], datasets: [] };
  protected chartOptions: ChartOptions<'doughnut'> = {};

  ngOnChanges(): void {
    const palette = chartPalette();
    const sum = this.data.reduce((acc, point) => acc + point.value, 0);
    const colors = this.data.map((_, index) => palette.tones[this.tones[index % this.tones.length]]);
    const share = (value: number) => formatChartValue(sum > 0 ? Math.round((value / sum) * 100) : 0, 'percent');

    this.empty = isChartEmpty(this.data);
    this.total = formatChartValue(sum);
    this.summary = `${chartSummary(this.title, this.data, 'number', this.unit)} Total : ${formatChartValue(sum, 'number', this.unit)}.`;
    this.legend = this.data.map((point, index) => ({
      label: point.label,
      value: formatChartValue(point.value),
      share: share(point.value),
      color: colors[index],
    }));

    this.chartData = {
      labels: this.data.map((point) => point.label),
      datasets: [
        {
          data: this.data.map((point) => point.value),
          backgroundColor: colors,
          hoverBackgroundColor: colors,
          borderColor: palette.surface, // fin liseré de la couleur de la carte entre les parts
          borderWidth: 3,
          hoverOffset: 6,
        },
      ],
    };
    this.chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '74%',
      animation: chartAnimation(),
      plugins: {
        legend: { display: false },
        tooltip: chartTooltip<'doughnut'>(
          palette,
          (value) => `${formatChartValue(value, 'number', this.unit)} · ${share(value)}`,
        ),
      },
    };
  }
}
