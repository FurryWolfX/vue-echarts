import { createApp, h, ref, shallowRef } from "vue";
import * as echarts from "echarts";
import type { EChartsOption } from "echarts";
import VueEcharts from "./VueEcharts.vue";

createApp({
  setup() {
    const carousel = ref({
      interval: 2000,
      loopSeries: false,
      seriesIndex: 0
    });
    const option = shallowRef<EChartsOption>({
      tooltip: {
        trigger: "axis"
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      },
      yAxis: {
        type: "value"
      },
      series: [
        {
          data: [820, 932, 901, 934, 1290, 1330, 1320],
          type: "line",
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              {
                offset: 0,
                color: "rgba(0,0,0,0)"
              },
              {
                offset: 1,
                color: "rgba(0,0,0,1)"
              }
            ])
          }
        }
      ]
    });

    return () =>
      h(VueEcharts, {
        renderer: "svg",
        option: option.value,
        carousel: carousel.value
      });
  }
}).mount("#app");
