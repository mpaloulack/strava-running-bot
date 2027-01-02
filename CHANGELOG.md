# Changelog

## [1.4.0](https://github.com/mpaloulack/strava-running-bot/compare/v1.3.0...v1.4.0) (2027-01-02)


### Features

* **activities:** post gym and racket sessions without distance ([#132](https://github.com/mpaloulack/strava-running-bot/issues/132)) ([fed3987](https://github.com/mpaloulack/strava-running-bot/commit/fed3987812ae513d037ae0c85fbb57a430782113))
* **leaderboard:** add cycling leaderboard ([#134](https://github.com/mpaloulack/strava-running-bot/issues/134)) ([b4ad5b2](https://github.com/mpaloulack/strava-running-bot/commit/b4ad5b2988cc1408e87eb5db299e97f78f7f3e58))


### Bug Fixes

* **activities:** do not re-post recent activities after a restart ([#133](https://github.com/mpaloulack/strava-running-bot/issues/133)) ([3fda923](https://github.com/mpaloulack/strava-running-bot/commit/3fda92390e41d8dd7c3a160b54384b2ab6af5614))

## [1.3.0](https://github.com/mpaloulack/strava-running-bot/compare/v1.2.0...v1.3.0) (2027-01-02)


### Features

* **leaderboard:** allow picking a specific year ([#127](https://github.com/mpaloulack/strava-running-bot/issues/127)) ([2b727a5](https://github.com/mpaloulack/strava-running-bot/commit/2b727a504be2f0abc00aec058c77d836ae4e4407))
* **members:** add /members remind for disconnected members ([#129](https://github.com/mpaloulack/strava-running-bot/issues/129)) ([56b846b](https://github.com/mpaloulack/strava-running-bot/commit/56b846b164cd1b9d495117a7cfddfb8e27600378))


### Bug Fixes

* **strava:** wait for the rate limit to reset instead of dropping requests ([#128](https://github.com/mpaloulack/strava-running-bot/issues/128)) ([10d6017](https://github.com/mpaloulack/strava-running-bot/commit/10d6017466df18410a7d9747dd886eff42170b44))

## [1.2.0](https://github.com/mpaloulack/strava-running-bot/compare/v1.1.5...v1.2.0) (2027-01-01)


### Features

* **leaderboard:** add time, pace, elevation and % of max heart rate ([#124](https://github.com/mpaloulack/strava-running-bot/issues/124)) ([d682266](https://github.com/mpaloulack/strava-running-bot/commit/d682266e7dcd4e309e19e5833d9a4b972c55929f))
* **leaderboard:** add yearly leaderboard ([#126](https://github.com/mpaloulack/strava-running-bot/issues/126)) ([6222941](https://github.com/mpaloulack/strava-running-bot/commit/6222941946ee23524243100518b75b942f41fc30))

## [1.1.5](https://github.com/mpaloulack/strava-running-bot/compare/v1.1.4...v1.1.5) (2026-12-27)


### Bug Fixes

* **deps:** update discord.js, @babel/parser and other dependencies ([#103](https://github.com/mpaloulack/strava-running-bot/issues/103)) ([0743df1](https://github.com/mpaloulack/strava-running-bot/commit/0743df1bbeb37e104c6c46bc73b78569de414bee))
* **deps:** update patch-level dependencies ([#118](https://github.com/mpaloulack/strava-running-bot/issues/118)) ([81416f0](https://github.com/mpaloulack/strava-running-bot/commit/81416f0a0417be1c68fc38bb9877d2429551fe24))

## [1.1.4](https://github.com/mpaloulack/strava-running-bot/compare/v1.1.3...v1.1.4) (2026-12-27)


### Bug Fixes

* **deps:** update dependencies ([#113](https://github.com/mpaloulack/strava-running-bot/issues/113)) ([dc1438d](https://github.com/mpaloulack/strava-running-bot/commit/dc1438d63b4cc5be6c5b9fdc5cad059feaf894e4))

## [1.1.3](https://github.com/mpaloulack/strava-running-bot/compare/v1.1.2...v1.1.3) (2026-10-10)


### Bug Fixes

* **docker:** move to Debian 13 and drop npm from the final image ([#98](https://github.com/mpaloulack/strava-running-bot/issues/98)) ([d502707](https://github.com/mpaloulack/strava-running-bot/commit/d502707693d9c06efa44df6da0acbc227e243102))

## [1.1.2](https://github.com/mpaloulack/strava-running-bot/compare/v1.1.1...v1.1.2) (2026-10-09)


### Bug Fixes

* **docker:** apply Debian security updates and bump proxy-addr to 2.0.8 ([#90](https://github.com/mpaloulack/strava-running-bot/issues/90)) ([279c3e1](https://github.com/mpaloulack/strava-running-bot/commit/279c3e12f29b6e7afafb7bf8def86643501bb690))

## [1.1.1](https://github.com/mpaloulack/strava-running-bot/compare/v1.1.0...v1.1.1) (2026-08-26)


### Bug Fixes

* **activity:** repost activities that are made public after being filtered ([#75](https://github.com/mpaloulack/strava-running-bot/issues/75)) ([faac58a](https://github.com/mpaloulack/strava-running-bot/commit/faac58afea765fa97f668a7269f08ad17adc0a08))

## [1.1.0](https://github.com/mpaloulack/strava-running-bot/compare/v1.0.0...v1.1.0) (2026-08-24)


### Features

* **health:** recover stalled request queues and alert when they happen ([#73](https://github.com/mpaloulack/strava-running-bot/issues/73)) ([e470f93](https://github.com/mpaloulack/strava-running-bot/commit/e470f930abbaa9d42a05e25f1cb58b808c0e2d15))

## [1.0.0](https://github.com/mpaloulack/strava-running-bot/compare/v1.0.0...v1.0.0) (2026-08-20)


### Bug Fixes

* unwedge Strava request queue and repair provider switching ([#69](https://github.com/mpaloulack/strava-running-bot/issues/69)) ([9b45bb6](https://github.com/mpaloulack/strava-running-bot/commit/9b45bb6f58266687f904e590d9e998022907be2d))
