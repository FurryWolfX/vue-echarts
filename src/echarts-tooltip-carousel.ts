import type { EChartsOption, EChartsType, ElementEvent } from "echarts";

export interface TooltipCarouselOptions {
  interval?: number;
  loopSeries?: boolean;
  seriesIndex?: number;
  updateData?: (() => void) | null;
}

export interface TooltipCarousel {
  clearLoop: () => void;
}

type CarouselSeries = {
  type?: string;
  data?: readonly unknown[];
};

type TipParams = {
  type: string;
  seriesIndex: number;
  dataIndex?: number;
  name?: string;
};

const tools = {
  /**
   * echarts tooltip 轮播
   * @param chart ECharts 实例
   * @param chartOption echarts 的配置信息
   * @param options 轮播选项
   */
  loopShowTooltip(
    chart: EChartsType,
    chartOption: EChartsOption,
    options?: TooltipCarouselOptions
  ): TooltipCarousel | undefined {
    const defaultOptions: Required<TooltipCarouselOptions> = {
      interval: 2000,
      loopSeries: false,
      seriesIndex: 0,
      updateData: null
    };

    if (!chart || !chartOption) {
      return;
    }

    let dataIndex = 0;
    let seriesIndex = 0;
    let timeTicket = 0;
    const series = (chartOption.series ?? []) as CarouselSeries[];
    const seriesLen = series.length;
    let dataLen = 0;
    let chartType: string | undefined;
    let first = true;
    let lastShowSeriesIndex = 0;
    let lastShowDataIndex = 0;
    if (seriesLen === 0) {
      return;
    }

    // 待处理列表
    // 不循环 series 时 seriesIndex 指定显示 tooltip 的系列，不指定默认为 0，指定多个则默认为第一个
    // 循环 series 时 seriesIndex 指定循环的 series，不指定则从 0 开始循环所有 series，指定单个则相当于不循环，指定多个
    const resolvedOptions: Required<TooltipCarouselOptions> = {
      interval: options?.interval || defaultOptions.interval,
      loopSeries: options?.loopSeries || defaultOptions.loopSeries,
      seriesIndex: options?.seriesIndex || defaultOptions.seriesIndex,
      updateData: options?.updateData || defaultOptions.updateData
    };

    // 如果设置的 seriesIndex 无效，则默认为 0
    if (
      resolvedOptions.seriesIndex < 0 ||
      resolvedOptions.seriesIndex >= seriesLen
    ) {
      seriesIndex = 0;
    } else {
      seriesIndex = resolvedOptions.seriesIndex;
    }

    /** 清除定时器 */
    function clearLoop() {
      if (timeTicket) {
        clearInterval(timeTicket);
        timeTicket = 0;
      }
      chart.off("mousemove", stopAutoShow);
      zRender.off("mousemove", zRenderMouseMove);
      zRender.off("globalout", zRenderGlobalOut);
    }

    /** 取消高亮 */
    function cancelHighlight() {
      const tempSeriesIndex =
        dataIndex === 0
          ? resolvedOptions.loopSeries
            ? seriesIndex === 0
              ? seriesLen - 1
              : seriesIndex - 1
            : seriesIndex
          : seriesIndex;
      const tempType = series[tempSeriesIndex]?.type;

      if (tempType === "pie" || tempType === "radar") {
        chart.dispatchAction({
          type: "downplay",
          seriesIndex: lastShowSeriesIndex,
          dataIndex: lastShowDataIndex
        });
      }
    }

    /** 自动轮播 tooltip */
    function autoShowTip() {
      let invalidSeries = 0;
      let invalidData = 0;

      function showTip() {
        // 判断是否更新数据
        if (
          dataIndex === 0 &&
          !first &&
          typeof resolvedOptions.updateData === "function"
        ) {
          resolvedOptions.updateData();
          chart.setOption(chartOption);
        }

        const currSeries = series[seriesIndex];
        if (
          !series ||
          series.length === 0 ||
          !currSeries ||
          !currSeries.type ||
          !currSeries.data ||
          !currSeries.data.length
        ) {
          return;
        }
        chartType = currSeries.type;
        dataLen = currSeries.data.length;

        const tipParams: TipParams = { seriesIndex, type: "showTip" };
        switch (chartType) {
          case "pie":
          case "map":
          case "chord": {
            const dataItem = currSeries.data[dataIndex] as
              | { name?: string }
              | null
              | undefined;
            tipParams.name = dataItem?.name;
            break;
          }
          case "radar":
            tipParams.seriesIndex = seriesIndex;
            tipParams.dataIndex = dataIndex;
            break;
          default:
            tipParams.dataIndex = dataIndex;
            break;
        }

        if (chartType === "pie" || chartType === "radar") {
          if (!first) {
            cancelHighlight();
          }

          // 高亮当前图形
          chart.dispatchAction({
            type: "highlight",
            seriesIndex,
            dataIndex
          });
        }

        // 防止 updateData 时先处理 tooltip 后刷新数据导致 tooltip 显示不正确
        setTimeout(() => {
          chart.dispatchAction(tipParams);
        }, 0);

        lastShowSeriesIndex = seriesIndex;
        lastShowDataIndex = dataIndex;
        dataIndex = (dataIndex + 1) % dataLen;
        if (resolvedOptions.loopSeries && dataIndex === 0) {
          // 数据索引归 0 表示当前系列数据已经循环完
          invalidData = 0;
          seriesIndex = (seriesIndex + 1) % seriesLen;
          if (seriesIndex === resolvedOptions.seriesIndex) {
            invalidSeries = 0;
          }
        }

        first = false;
      }

      showTip();
      timeTicket = setInterval(showTip, resolvedOptions.interval);
    }

    // 关闭轮播
    function stopAutoShow() {
      if (timeTicket) {
        clearInterval(timeTicket);
        timeTicket = 0;

        if (chartType === "pie" || chartType === "radar") {
          cancelHighlight();
        }
      }
    }

    const zRender = chart.getZr();

    function zRenderMouseMove(param: ElementEvent) {
      if (param.event) {
        // 阻止 canvas 上的鼠标移动事件冒泡
        param.event.cancelBubble = true;
      }

      stopAutoShow();
    }

    // 离开 echarts 图时恢复自动轮播
    function zRenderGlobalOut() {
      if (!timeTicket) {
        autoShowTip();
      }
    }

    // 鼠标在 echarts 图上时停止轮播
    chart.on("mousemove", stopAutoShow);
    zRender.on("mousemove", zRenderMouseMove);
    zRender.on("globalout", zRenderGlobalOut);

    autoShowTip();

    return {
      clearLoop
    };
  }
};

export default tools;
