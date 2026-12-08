// search skill 的契约测试。它是三个技能里唯一原本就写对了入口守卫的 ——
// 这里把正确行为钉住，防止将来有人为了「统一风格」把 pathToFileURL 改回
// `file://${process.argv[1]}`。
//
// 另外锁住两条安全边界：只允许两个 origin、参数越界必须本地拒绝。
// 不发起任何真实网络请求（需要网络的路径都用注入的 fetch 或直接不跑）。
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, "scripts", "search.mjs");

function run(cwd, args) {
  return spawnSync(process.execPath, [path.join(cwd, "scripts", "search.mjs"), ...args], { cwd, encoding: "utf8" });
}

test("含空格和中文的安装路径下 CLI 仍然会执行", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "xsai search 技能-"));
  try {
    fs.cpSync(path.join(ROOT, "scripts"), path.join(dir, "scripts"), { recursive: true });
    const result = run(dir, ["--help"]);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /--query/, "stdout 为空说明入口守卫没命中");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("普通路径下 --help 正常输出", () => {
  const result = run(ROOT, ["--help"]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /--kind all\|skill\|mcp\|tool\|github/);
});

// 安全边界：查询内容不许发给主站以外的任何主机。
test("只允许两个 origin，其它主机一律拒绝", () => {
  for (const url of ["https://evil.example", "http://10.0.0.1:8080", "https://xsai5.xyz.evil.com"]) {
    const result = run(ROOT, ["--query", "x", "--base-url", url]);
    assert.equal(result.status, 1, `${url} 应该被拒绝`);
    assert.match(result.stderr, /仅允许/);
  }
});

test("带凭据或路径的 base-url 也要拒绝", () => {
  for (const url of ["https://u:p@xsai5.xyz", "https://xsai5.xyz/api", "https://xsai5.xyz/?q=1"]) {
    const result = run(ROOT, ["--query", "x", "--base-url", url]);
    assert.equal(result.status, 1, `${url} 应该被拒绝`);
  }
});

test("参数越界在本地就报错，不发请求", () => {
  // 空字符串会被「--flag 后面没值」的通用校验先拦下，报的是通用文案；
  // 超长值才走到 --query 的专项校验。两条都是本地拒绝、退出码 1，符合契约。
  const cases = [
    [["--query", ""], /参数无效/],
    [["--query", "x".repeat(257)], /--query 必须为/],
    [["--query", "x", "--page-size", "101"], /--page-size 参数无效/],
    [["--query", "x", "--kind", "bogus"], /--kind 参数无效/],
    [["--query", "x", "--tool", "BAD TOOL!"], /--tool 参数无效/]
  ];
  for (const [args, pattern] of cases) {
    const result = run(ROOT, args);
    assert.equal(result.status, 1, `${args.join(" ")} 应该失败`);
    assert.match(result.stderr, pattern);
  }
});

test("未知参数直接失败，不静默忽略", () => {
  const result = run(ROOT, ["--query", "x", "--unknown-flag", "1"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /参数无效/);
});
