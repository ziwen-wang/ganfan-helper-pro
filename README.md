# 🍱 干饭抽签助手 (Ganfan Helper Pro)

> 解决全人类“今天吃什么”的终极难题。一个基于微信小程序原生开发的轻量级实用工具。

![Status](https://img.shields.io/badge/Status-Active-success)
![Platform](https://img.shields.io/badge/Platform-WeChat_Mini_Program-07C160)
![License](https://img.shields.io/badge/License-MIT-blue)

## 📖 项目简介

**干饭抽签助手** 是一款针对“选择困难症”人群设计的微信小程序。它通过高频快闪的视觉效果和震动反馈，帮助用户快速决定下一顿吃什么。

本项目专为**流量主变现**设计，内置了 Banner 广告位和激励视频广告逻辑，旨在通过低维护成本实现被动收入。

## ✨ 核心功能
- ** 扫描附近餐厅**：利用微信定位功能，获取用户周边餐饮选项。
- **🎰 随机抽签**：高频滚动的菜单，带有视觉暂留效果和震动反馈。
- **📝 默认菜单库**：内置 20+ 种常见餐饮选项（麻辣烫、火锅、肯德基等）。
- **💰 流量主变现**：
  - **底部 Banner**：常驻页面底部，高曝光。
  - **激励视频**：用户尝试“自定义菜单”时触发，高 eCPM 收益。
- **⚡️ 极简体验**：无后端、无数据库，纯前端逻辑，打开即用。

## 🛠️ 开发启动
1. 打开微信开发者工具，选择“导入项目”。
2. 项目目录选择当前仓库根目录。
3. AppID 可先使用测试号或保留 `touristappid`。
4. 编译后即可预览首页抽签与菜单设置功能。

## 🔑 位置服务配置（必需）
为保证仓库安全，密钥已移出版本控制。

1. 复制配置模板：将 `utils/config.example.js` 复制为 `utils/config.js`。
2. 填写 `MAP_KEY` 和 `MAP_SECRET`（腾讯位置服务 WebServiceAPI Key 与 SecretKey）。
3. 在腾讯位置服务控制台开启 WebServiceAPI 与签名校验。

> `utils/config.js` 已加入 .gitignore，不会提交到 GitHub。

## 📂 目录结构
- app.js / app.json / app.wxss
- pages/
  - index/ 抽签首页
  - settings/ 菜单设置
- utils/ 公共工具
- assets/ 资源占位
- project.config.json / sitemap.json