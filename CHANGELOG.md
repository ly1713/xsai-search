# Changelog

## 2.0.2 - 2026-12-09

- `npm test` 改成显式文件路径 `node --test test/cli-contract.test.mjs`。原来的
  `node --test test/` 在 Windows 上会把 `test` 当成模块名去 resolve，直接报
  `Cannot find module ...\test` —— 技能本身在 Windows 上已经能用了，但开发者照着
  README 跑测试会以为代码坏了。
- 本次无行为变更，脚本逻辑与 2.0.1 完全一致。

## 2.0.1 - 2026-12-09

- 新增 `test/cli-contract.test.mjs`（6 个用例）。本技能的入口判断原本就用
  `pathToFileURL(process.argv[1]).href`，是三个技能里唯一写对的；测试把这条正确行为钉住，
  防止将来为了「统一风格」被改回 `file://${process.argv[1]}`（那个写法在含空格、中文路径和
  Windows 上都会静默失效）。
- 同时锁住两条安全边界：`--base-url` 只允许 `https://xsai5.xyz` 与开发地址、带凭据或路径的
  origin 必须拒绝、参数越界在本地就失败且不发请求。
- `package.json` 增加 `npm test`。
