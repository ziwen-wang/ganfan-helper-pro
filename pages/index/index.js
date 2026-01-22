const { DEFAULT_MENU } = require("../../utils/menu");

const STORAGE_KEY = "ganfan_menu";
const THEME_KEY = "ganfan_theme";

Page({
  data: {
    menuList: DEFAULT_MENU,
    currentItem: "点击开始",
    rolling: false,
    timerId: null,
    showSharePanel: false,
    rollIndex: 0,
    rollPrev: "",
    rollCurrent: "点击开始",
    rollNext: "",
    shouldMarquee: false,
    theme: "default"
  },

  autoStopTimerId: null,

  onShow() {
    this.loadTheme();
    const stored = wx.getStorageSync(STORAGE_KEY);
    if (Array.isArray(stored) && stored.length > 0) {
      this.setData({ menuList: stored }, () => {
        this.initRollItems();
      });
    } else {
      this.setData({ menuList: DEFAULT_MENU }, () => {
        this.initRollItems();
      });
    }
  },

  loadTheme() {
    const storedTheme = wx.getStorageSync(THEME_KEY);
    const theme = storedTheme === "pink" ? "pink" : "default";
    if (theme !== this.data.theme) {
      this.setData({ theme });
    }
  },

  onUnload() {
    this.clearTimer();
    this.clearAutoStopTimer();
  },

  pickRandomItem() {
    const { menuList } = this.data;
    if (!menuList.length) {
      return "暂无菜单";
    }
    const index = Math.floor(Math.random() * menuList.length);
    return menuList[index];
  },

  handleStart() {
    if (this.data.rolling) {
      return;
    }
    if (!this.data.menuList.length) {
      wx.showToast({ title: "暂无菜单", icon: "none" });
      return;
    }
    this.setData({
      rolling: true,
      showSharePanel: false
    });

    this.clearAutoStopTimer();

    const startIndex = this.getRandomIndex();
    this.updateRollItems(startIndex);

    const timerId = setInterval(() => {
      const nextIndex = this.data.rollIndex + 1;
      this.updateRollItems(nextIndex);
      wx.vibrateShort({ type: "light" });
    }, 80);

    this.setData({ timerId });

    const delay = this.getRandomStopDelay();
    this.autoStopTimerId = setTimeout(() => {
      this.handleStop();
    }, delay);
  },

  handleStop() {
    if (!this.data.rolling) {
      return;
    }
    this.clearTimer();
    this.clearAutoStopTimer();
    this.setData({
      rolling: false,
      currentItem: this.data.rollCurrent,
      showSharePanel: true
    }, () => {
      this.updateMarqueeState();
    });
    wx.vibrateShort({ type: "medium" });
  },

  handleToggle() {
    if (this.data.rolling) {
      this.handleStop();
    } else {
      this.handleStart();
    }
  },

  clearTimer() {
    if (this.data.timerId) {
      clearInterval(this.data.timerId);
      this.setData({ timerId: null });
    }
  },

  clearAutoStopTimer() {
    if (this.autoStopTimerId) {
      clearTimeout(this.autoStopTimerId);
      this.autoStopTimerId = null;
    }
  },

  getRandomStopDelay() {
    const min = 2000;
    const max = 10000;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  initRollItems() {
    if (!this.data.menuList.length) {
      this.setData({
        rollPrev: "",
        rollCurrent: "暂无菜单",
        rollNext: "",
        currentItem: "暂无菜单",
        rollIndex: 0,
        shouldMarquee: false
      });
      return;
    }
    const index = this.getRandomIndex();
    this.updateRollItems(index, true);
  },

  updateRollItems(index, checkMarquee) {
    const list = this.data.menuList;
    if (!list.length) {
      this.setData({
        rollPrev: "",
        rollCurrent: "暂无菜单",
        rollNext: "",
        currentItem: "暂无菜单",
        rollIndex: 0,
        shouldMarquee: false
      });
      return;
    }
    const len = list.length;
    const safeIndex = ((index % len) + len) % len;
    const prev = list[(safeIndex - 1 + len) % len];
    const curr = list[safeIndex];
    const next = list[(safeIndex + 1) % len];
    this.setData({
      rollIndex: safeIndex,
      rollPrev: prev,
      rollCurrent: curr,
      rollNext: next,
      currentItem: curr
    }, () => {
      if (checkMarquee && !this.data.rolling) {
        this.updateMarqueeState();
      }
    });
  },

  getRandomIndex() {
    const len = this.data.menuList.length;
    if (!len) {
      return 0;
    }
    return Math.floor(Math.random() * len);
  },

  updateMarqueeState() {
    const query = wx.createSelectorQuery().in(this);
    query.select(".marquee").boundingClientRect();
    query.select(".marquee-text").boundingClientRect();
    query.exec((res) => {
      if (!Array.isArray(res) || res.length < 2) {
        return;
      }
      const container = res[0];
      const text = res[1];
      if (!container || !text) {
        return;
      }
      const shouldMarquee = text.width > container.width + 2;
      if (shouldMarquee !== this.data.shouldMarquee) {
        this.setData({ shouldMarquee });
      }
    });
  },

  onShareAppMessage() {
    return {
      title: `我抽到了：${this.data.currentItem}`,
      path: "/pages/index/index",
      imageUrl: ""
    };
  },

  goSettings() {
    wx.navigateTo({ url: "/pages/settings/index" });
  }
});
