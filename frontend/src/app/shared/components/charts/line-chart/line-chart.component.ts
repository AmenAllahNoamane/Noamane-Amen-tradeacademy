import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, signal } from '@angular/core';
import { ChartData, ChartOptions, ScriptableContext } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

import {
  CHART_PROVIDERS,
  ChartPoint,
  ChartUnit,
  ChartValueFormat,
  chartAnimation,
  chartPalette,
  chartScale,
  chartSummary,
  chartTooltip,
  formatChartValue,
  isChartEmpty,
  withAlpha,
} from '../../../charts/chart-theme';
import { ChartFrameComponent } from '../chart-frame/chart-frame.component';

/**
 * Courbe (évolution dans le temps), ex. « Nouvelles inscriptions par semaine ».
 *   <app-line-chart title="Inscriptions" [data]="points" [unit]="{ singular: 'inscription', plural: 'inscriptions' }" />
 * @Input data : [{ label, value }] dans l'ordre chronologique ; title, subtitle, loading, error,
 * emptyMessage, format ('number' | 'percent'), unit, tooltipTitlePrefix. @Output retry.
 * Courbe platine + dégradé dessous, points visibles au survol seulement.
 */
@Component({
  selector: 'app-line-chart',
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
      @if (inView()) {
        <div [style.height.px]="height">
          <canvas baseChart type="line" [data]="chartData" [options]="chartOptions" role="img" [attr.aria-label]="summary"></canvas>
        </div>
      }
    </app-chart-frame>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineChartComponent implements OnChanges {
  /** Points de la courbe, du plus ancien au plus récent. */
  @Input() data: ChartPoint[] = [];
  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
  @Input() loading = false;
  @Input() error = '';
  @Input() emptyMessage = 'Aucune donnée sur la période.';
  @Input() format: ChartValueFormat = 'number';
  @Input() unit: ChartUnit | null = null;
  /** Début du titre de l'info-bulle, ex. « Semaine du » → « Semaine du 14 sept. ». */
  @Input() tooltipTitlePrefix = '';
  @Input() height = 260;

  @Output() readonly retry = new EventEmitter<void>();

  /** Le canvas n'est créé qu'une fois la carte visible (animation d'apparition). */
  protected readonly inView = signal(false);
  protected empty = true;
  protected summary = '';
  protected chartData: ChartData<'line'> = { labels: [], datasets: [] };
  protected chartOptions: ChartOptions<'line'> = {};

  ngOnChanges(): void {
    this.empty = isChartEmpty(this.data);
    this.summary = chartSummary(this.title, this.data, this.format, this.unit);

    const palette = chartPalette();
    const accent = palette.tones.accent;
    this.chartData = {
      labels: this.data.map((point) => point.label),
      datasets: [
        {
          data: this.data.map((point) => point.value),
          borderColor: accent,
          borderWidth: 2,
          // Courbe adoucie « monotone » : contrairement à une simple tension,
          // elle ne dépasse jamais les points, donc ne passe pas sous 0 entre deux semaines.
          cubicInterpolationMode: 'monotone',
          fill: true,
          // Dégradé vertical : accent à 22 % en haut → transparent en bas (calculé quand la zone est connue).
          backgroundColor: (context: ScriptableContext<'line'>) => {
            const { chart } = context;
            if (!chart.chartArea) return 'transparent';
            const gradient = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
            gradient.addColorStop(0, withAlpha(accent, 0.22));
            gradient.addColorStop(1, withAlpha(accent, 0));
            return gradient;
          },
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHitRadius: 16,
          pointBackgroundColor: palette.tones['accent-light'],
          pointBorderColor: palette.surface,
          pointBorderWidth: 2,
        },
      ],
    };
    this.chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      animation: chartAnimation(),
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: chartScale(palette, { grid: false }),
        y: { ...chartScale(palette, { grid: true, percent: this.format === 'percent' }), beginAtZero: true },
      },
      plugins: {
        legend: { display: false },
        tooltip: chartTooltip<'line'>(
          palette,
          (value) => formatChartValue(value, this.format, this.unit),
          this.tooltipTitlePrefix ? `${this.tooltipTitlePrefix} ` : '',
        ),
      },
    };
  }
}
