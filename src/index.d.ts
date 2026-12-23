import type { DefineComponent } from "vue";
import type { EChartsOption, EChartsType } from "echarts";
import type { TooltipCarouselOptions } from "./echarts-tooltip-carousel";

export interface VueEchartsProps {
  option?: EChartsOption;
  noMerge?: boolean;
  renderer?: "canvas" | "svg";
  carousel?: TooltipCarouselOptions | null;
}

export interface VueEchartsMethods {
  initCarousel(): void;
  clearCarousel(): void;
  resizeChart(): void;
  getChart(): EChartsType | null;
}

declare const VueEcharts: DefineComponent<
  VueEchartsProps,
  {},
  {},
  {},
  {},
  VueEchartsMethods
>;

export default VueEcharts;
