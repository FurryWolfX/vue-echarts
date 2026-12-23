<template>
  <div ref="chartRef" style="width: 100%;height: 100%;"></div>
</template>

<script setup lang="ts">
import { onActivated, onBeforeUnmount, onMounted, ref, watch } from "vue";
import * as echarts from "echarts";
import type { ECElementEvent, EChartsOption, EChartsType } from "echarts";
import tooltipCarousel from "./echarts-tooltip-carousel";
import type {
  TooltipCarousel,
  TooltipCarouselOptions
} from "./echarts-tooltip-carousel";

type RendererType = "canvas" | "svg";

const props = withDefaults(
  defineProps<{
    option?: EChartsOption;
    noMerge?: boolean;
    renderer?: RendererType;
    carousel?: TooltipCarouselOptions | null;
  }>(),
  {
    option: () => ({}),
    noMerge: true,
    renderer: "canvas",
    carousel: null
  }
);

const emit = defineEmits<{
  click: [params: ECElementEvent];
}>();

const chartRef = ref<HTMLDivElement | null>(null);
let myChart: EChartsType | null = null;
let loopShow: TooltipCarousel | null = null;

function initCarousel() {
  clearCarousel();
  if (props.carousel && myChart) {
    loopShow =
      tooltipCarousel.loopShowTooltip(
        myChart,
        props.option,
        props.carousel
      ) ?? null;
  }
}

function clearCarousel() {
  if (loopShow) {
    // 重启轮播
    loopShow.clearLoop();
    loopShow = null;
  }
}

function resizeChart() {
  myChart?.resize();
}

function getChart() {
  return myChart;
}

onMounted(() => {
  if (!chartRef.value) {
    return;
  }
  myChart = echarts.init(chartRef.value, undefined, {
    renderer: props.renderer || "canvas"
  });
  myChart.setOption(props.option);
  myChart.on("click", param => {
    emit("click", param);
  });
  initCarousel();
  window.addEventListener("resize", resizeChart);
});

onActivated(() => {
  resizeChart();
});

onBeforeUnmount(() => {
  clearCarousel();
  myChart?.dispose();
  window.removeEventListener("resize", resizeChart);
});

watch(
  () => props.option,
  () => {
    // 深度监听，可监听到对象、数组的变化
    myChart?.setOption(props.option, props.noMerge);
    initCarousel();
  },
  { deep: true }
);

watch(
  () => props.carousel,
  () => {
    initCarousel();
  },
  { deep: true }
);

defineExpose({
  initCarousel,
  clearCarousel,
  resizeChart,
  getChart
});
</script>
