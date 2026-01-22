const { DEFAULT_MENU } = require("../../utils/menu");
const { MAP_KEY, MAP_SECRET, MAP_BASE_URL, MAP_BASE_PATH } = require("../../utils/config");
const { signTencentRequest, buildEncodedQueryString } = require("../../utils/tx-sign");

const STORAGE_KEY = "ganfan_menu";
const THEME_KEY = "ganfan_theme";

const MAX_SCAN_RESULTS = 12;
const DEFAULT_SCAN_RADIUS = 1000;

Page({
  data: {
    inputValue: "",
    customList: [],
    scanning: false,
    priceMin: "",
    priceMax: "",
    radiusKm: "1",
    scanPageIndex: 1,
    lastScanLocation: null,
    theme: "default",
    scanResults: [],
    showScanModal: false
  },

  onLoad() {
    this.loadTheme();
    this.refreshList();
  },

  onShow() {
    this.loadTheme();
  },

  loadTheme() {
    const storedTheme = wx.getStorageSync(THEME_KEY);
    const theme = storedTheme === "pink" ? "pink" : "default";
    this.setData({ theme });
  },

  handleThemeChange(e) {
    const theme = e.currentTarget.dataset.theme === "pink" ? "pink" : "default";
    wx.setStorageSync(THEME_KEY, theme);
    this.setData({ theme });
  },

  refreshList() {
    const stored = wx.getStorageSync(STORAGE_KEY);
    const list = Array.isArray(stored) ? stored : DEFAULT_MENU;
    this.setData({ customList: list });
  },

  handleInput(e) {
    this.setData({ inputValue: e.detail.value });
  },

  handlePriceMin(e) {
    this.setData({ priceMin: e.detail.value });
  },

  handlePriceMax(e) {
    this.setData({ priceMax: e.detail.value });
  },

  handleRadiusKm(e) {
    this.setData({ radiusKm: e.detail.value });
  },

  addItem() {
    const value = this.data.inputValue.trim();
    if (!value) {
      wx.showToast({ title: "请输入内容", icon: "none" });
      return;
    }

    const nextList = [...this.data.customList, value];
    wx.setStorageSync(STORAGE_KEY, nextList);
    this.setData({ inputValue: "", customList: nextList });
  },

  removeItem(e) {
    const index = e.currentTarget.dataset.index;
    const nextList = this.data.customList.filter((_, i) => i !== index);
    wx.setStorageSync(STORAGE_KEY, nextList);
    this.setData({ customList: nextList });
  },

  resetDefaults() {
    wx.setStorageSync(STORAGE_KEY, DEFAULT_MENU);
    this.setData({ customList: DEFAULT_MENU });
    wx.showToast({ title: "已恢复默认", icon: "success" });
  },

  scanNearby() {
    if (this.data.scanning) {
      return;
    }

    if (!MAP_KEY || MAP_KEY === "YOUR_TENCENT_MAP_KEY") {
      wx.showModal({
        title: "需要配置 Key",
        content: "请在 utils/config.js 中填写腾讯位置服务 Key。",
        showCancel: false
      });
      return;
    }

    if (!MAP_SECRET || MAP_SECRET === "YOUR_TENCENT_MAP_SECRET") {
      wx.showModal({
        title: "需要配置签名",
        content: "请在 utils/config.js 中填写腾讯位置服务 Secret Key（签名校验）。",
        showCancel: false
      });
      return;
    }

    this.setData({
      scanning: true,
      scanPageIndex: 1,
      showScanModal: false
    });
    wx.showLoading({ title: "扫描中..." });

    wx.getLocation({
      type: "gcj02",
      success: (loc) => {
        const latitude = loc.latitude;
        const longitude = loc.longitude;
        this.setData({ lastScanLocation: { latitude, longitude } });
        this.fetchNearby({ latitude, longitude, replaceAll: true });
      },
      fail: (err) => {
        wx.hideLoading();
        this.setData({ scanning: false });
        const msg = err && err.errMsg ? err.errMsg : "定位失败";
        if (msg.includes("auth") || msg.includes("authorize") || msg.includes("permission")) {
          wx.showModal({
            title: "需要定位权限",
            content: "请在设置中开启定位权限后重试。",
            confirmText: "去设置",
            success: (res) => {
              if (res.confirm) {
                wx.openSetting({});
              }
            }
          });
        } else {
          wx.showModal({
            title: "定位失败",
            content: msg,
            showCancel: false
          });
        }
      }
    });
  },

  scanMore() {
    if (this.data.scanning) {
      return;
    }

    if (!this.data.lastScanLocation) {
      this.scanNearby();
      return;
    }

    this.setData({
      scanning: true,
      scanPageIndex: this.data.scanPageIndex + 1,
      showScanModal: false
    });
    wx.showLoading({ title: "扫描中..." });

    const { latitude, longitude } = this.data.lastScanLocation;
    this.fetchNearby({ latitude, longitude, replaceAll: false });
  },

  fetchNearby({ latitude, longitude, replaceAll }) {
    const minPrice = this.parsePrice(this.data.priceMin);
    const maxPrice = this.parsePrice(this.data.priceMax);
    const radius = this.parseRadius(this.data.radiusKm);

    const requestParams = {
      boundary: `nearby(${latitude},${longitude},${radius})`,
      keyword: "餐厅",
      page_size: MAX_SCAN_RESULTS,
      page_index: this.data.scanPageIndex,
      orderby: "distance",
      key: MAP_KEY
    };

    const sig = signTencentRequest({
      path: MAP_BASE_PATH,
      params: requestParams,
      secret: MAP_SECRET
    });

    const requestParamsWithSig = {
      ...requestParams,
      sig
    };

    const query = buildEncodedQueryString(requestParamsWithSig);
    const requestUrl = `${MAP_BASE_URL}?${query}`;

    wx.request({
      url: requestUrl,
      method: "GET",
      success: (res) => {
        const data = res.data || {};
        if (data.status !== 0 || !Array.isArray(data.data)) {
          wx.showModal({
            title: "扫描失败",
            content: data.message || "接口返回异常，请稍后重试。",
            showCancel: false
          });
          return;
        }

        const places = data.data
          .map((item) => this.normalizePlace(item))
          .filter((item) => this.isPriceInRange(item.price, minPrice, maxPrice))
          .filter((item) => item.displayName);

        if (!places.length) {
          wx.showToast({ title: "附近暂无结果", icon: "none" });
          return;
        }

        const scanResults = this.buildScanResults(places);
        this.setData({
          scanResults,
          showScanModal: true
        });
      },
      fail: (err) => {
        wx.showModal({
          title: "请求失败",
          content: err && err.errMsg ? err.errMsg : "请检查网络或请求域名白名单。",
          showCancel: false
        });
      },
      complete: () => {
        wx.hideLoading();
        this.setData({ scanning: false });
      }
    });
  },

  mergeScanResult(names, replaceAll) {
    const base = replaceAll ? [] : this.data.customList;
    const set = new Set(base);
    names.forEach((name) => set.add(name));
    return Array.from(set);
  },

  normalizePlace(item) {
    const title = item && item.title ? item.title : "";
    const price = this.parsePrice(item && (item.price || item.average_price));
    const displayName = price ? `${title}（¥${price}）` : title;
    const address = item && (item.address || item.addr) ? (item.address || item.addr) : "";
    const distance = item && (item._distance || item.distance) ? (item._distance || item.distance) : null;
    const distanceText = this.formatDistance(distance);
    return { displayName, price, address, distanceText };
  },

  formatDistance(distance) {
    const num = Number(distance);
    if (Number.isNaN(num) || num <= 0) {
      return "";
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}km`;
    }
    return `${Math.round(num)}m`;
  },

  parsePrice(value) {
    if (value === undefined || value === null || value === "") {
      return null;
    }
    const num = Number(value);
    if (Number.isNaN(num) || num <= 0) {
      return null;
    }
    return Math.round(num);
  },

  parseRadius(value) {
    const num = Number(value);
    if (Number.isNaN(num) || num <= 0) {
      return DEFAULT_SCAN_RADIUS;
    }
    const meters = Math.round(num * 1000);
    return Math.min(Math.max(meters, 200), 5000);
  },

  isPriceInRange(price, minPrice, maxPrice) {
    if (price === null || price === undefined) {
      return true;
    }
    if (minPrice !== null && price < minPrice) {
      return false;
    }
    if (maxPrice !== null && price > maxPrice) {
      return false;
    }
    return true;
  },

  applyScanReplace() {
    const selected = this.getSelectedScanNames();
    if (!selected.length) {
      wx.showToast({ title: "请先选择餐厅", icon: "none" });
      return;
    }
    const nextList = this.mergeScanResult(selected, true);
    wx.setStorageSync(STORAGE_KEY, nextList);
    this.setData({
      customList: nextList,
      showScanModal: false
    });
    wx.showToast({ title: "已替换菜单", icon: "success" });
  },

  applyScanAppend() {
    const selected = this.getSelectedScanNames({ excludeExisting: true });
    if (!selected.length) {
      wx.showToast({ title: "请先选择餐厅", icon: "none" });
      return;
    }
    const nextList = this.mergeScanResult(selected, false);
    wx.setStorageSync(STORAGE_KEY, nextList);
    this.setData({
      customList: nextList,
      showScanModal: false
    });
    wx.showToast({ title: "已追加菜单", icon: "success" });
  },

  cancelScanPreview() {
    this.setData({
      showScanModal: false
    });
  },

  toggleScanItem(e) {
    const index = e.currentTarget.dataset.index;
    const next = this.data.scanResults.map((item, i) =>
      i === index ? { ...item, selected: !item.selected } : item
    );
    this.setData({ scanResults: next });
  },

  selectAllScan() {
    const next = this.data.scanResults.map((item) => ({ ...item, selected: true }));
    this.setData({ scanResults: next });
  },

  clearScanSelection() {
    const next = this.data.scanResults.map((item) => ({ ...item, selected: false }));
    this.setData({ scanResults: next });
  },

  getSelectedScanNames(options = {}) {
    const { excludeExisting } = options;
    return this.data.scanResults
      .filter((item) => item.selected)
      .filter((item) => (excludeExisting ? !item.exists : true))
      .map((item) => item.name);
  },

  buildScanResults(places) {
    const existingSet = new Set(this.data.customList);
    return places.map((place) => {
      const exists = existingSet.has(place.displayName);
      return {
        name: place.displayName,
        address: place.address,
        distanceText: place.distanceText,
        selected: !exists,
        exists
      };
    });
  }
});
