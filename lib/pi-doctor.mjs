#!/usr/bin/env node
/**
 * pi-doctor.mjs —— 借鉴 pi-rust 的离线配置校验、compat 显式告警与 `auth check` 连通性探针。
 *
 * 用法：
 *   node pi-doctor.mjs                          # 检查默认 ~/.pi/agent/
 *   node pi-doctor.mjs --agent-dir <dir>        # 检查指定配置目录
 *   node pi-doctor.mjs --check-auth <provider>  # 对指定 provider 做鉴权/连通性探针（限时 + 16KiB 错误体截断）
 *   node pi-doctor.mjs --json                   # 输出机器可读 JSON
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execSync } from "node:child_process";

const KNOWN_COMPAT_KEYS = new Set([
  "supportsStore",
  "supportsDeveloperRole",
  "supportsReasoningEffort",
  "supportsLongCacheRetention",
  "maxTokensField",
  "thinkingFormat",
  "requiresReasoningContent",
  "requiresReasoningContentOnAssistantMessages",
  "requiresThinkingAsText",
  "supportsStrictMode",
  "supportsUsageInStreaming",
  "supportsParallelToolCalls",
]);

const KNOWN_THINKING_FORMATS = new Set(["openai", "deepseek", "anthropic", "xai", "qwen", "zai", "google"]);
const MAX_ERR_BODY_BYTES = 16 * 1024;

function parseArgs(argv) {
  const opts = {
    agentDir: process.env.PI_CODING_AGENT_DIR || path.join(os.homedir(), ".pi", "agent"),
    checkAuth: null,
    timeoutMs: 10_000,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--agent-dir" && argv[i + 1]) opts.agentDir = path.resolve(argv[++i]);
    else if (a === "--check-auth" && argv[i + 1]) opts.checkAuth = argv[++i];
    else if (a === "--timeout" && argv[i + 1]) opts.timeoutMs = Math.max(1000, Number(argv[++i]) || 10_000);
    else if (a === "--json") opts.json = true;
  }
  return opts;
}

function readJson(filePath, issues) {
  if (!fs.existsSync(filePath)) {
    issues.push({ level: "warn", scope: path.basename(filePath), message: `文件不存在: ${filePath}` });
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    issues.push({ level: "error", scope: path.basename(filePath), message: `JSON 解析失败: ${err.message}` });
    return null;
  }
}

function validateModels(modelsData, issues) {
  const providerIndex = new Map();
  if (!modelsData || typeof modelsData !== "object" || !modelsData.providers || typeof modelsData.providers !== "object") {
    issues.push({ level: "error", scope: "models.json", message: "缺少顶层 providers 对象" });
    return providerIndex;
  }

  for (const [provName, prov] of Object.entries(modelsData.providers)) {
    if (!prov || typeof prov !== "object") {
      issues.push({ level: "error", scope: `models.json:${provName}`, message: "provider 配置不是对象" });
      continue;
    }
    if (!prov.baseUrl || typeof prov.baseUrl !== "string") {
      issues.push({ level: "warn", scope: `models.json:${provName}`, message: "缺少 baseUrl" });
    }
    if (typeof prov.apiKey === "string") {
      if (/^__[A-Z0-9_]+__$/.test(prov.apiKey)) {
        issues.push({ level: "warn", scope: `models.json:${provName}`, message: `apiKey 仍是占位符 ${prov.apiKey}` });
      } else if (prov.apiKey.startsWith("$") && !process.env[prov.apiKey.slice(1)]) {
        issues.push({ level: "warn", scope: `models.json:${provName}`, message: `环境变量 ${prov.apiKey} 未设置` });
      }
    }

    const seenModels = new Set();
    const models = Array.isArray(prov.models) ? prov.models : [];
    for (const m of models) {
      if (!m || typeof m !== "object" || !m.id) {
        issues.push({ level: "error", scope: `models.json:${provName}`, message: "存在缺少 id 的模型项" });
        continue;
      }
      if (seenModels.has(m.id)) {
        issues.push({ level: "warn", scope: `models.json:${provName}/${m.id}`, message: "重复的模型 id" });
      }
      seenModels.add(m.id);

      if (m.compat !== undefined) {
        if (!m.compat || typeof m.compat !== "object" || Array.isArray(m.compat)) {
          issues.push({ level: "error", scope: `models.json:${provName}/${m.id}`, message: "compat 必须是对象" });
        } else {
          for (const k of Object.keys(m.compat)) {
            if (!KNOWN_COMPAT_KEYS.has(k)) {
              issues.push({ level: "warn", scope: `models.json:${provName}/${m.id}`, message: `未知 compat 字段: ${k}` });
            }
          }
          if (
            m.compat.thinkingFormat !== undefined &&
            !KNOWN_THINKING_FORMATS.has(String(m.compat.thinkingFormat))
          ) {
            issues.push({
              level: "warn",
              scope: `models.json:${provName}/${m.id}`,
              message: `未知 thinkingFormat: ${m.compat.thinkingFormat}`,
            });
          }
          if (
            m.compat.requiresReasoningContent !== undefined &&
            m.compat.requiresReasoningContentOnAssistantMessages !== undefined &&
            m.compat.requiresReasoningContent !== m.compat.requiresReasoningContentOnAssistantMessages
          ) {
            issues.push({
              level: "warn",
              scope: `models.json:${provName}/${m.id}`,
              message: "requiresReasoningContent 与 requiresReasoningContentOnAssistantMessages 值冲突",
            });
          }
        }
      }
    }
    providerIndex.set(provName, { prov, models: seenModels });
  }
  return providerIndex;
}

function validateSettings(settings, providerIndex, issues) {
  if (!settings || typeof settings !== "object") return;
  const dp = settings.defaultProvider;
  const dm = settings.defaultModel;
  if (dp && providerIndex.size > 0) {
    const entry = providerIndex.get(dp);
    if (!entry) {
      issues.push({ level: "warn", scope: "settings.json", message: `defaultProvider "${dp}" 未在 models.json 中定义` });
    } else if (dm && !entry.models.has(dm)) {
      issues.push({ level: "warn", scope: "settings.json", message: `defaultModel "${dp}/${dm}" 未在 models.json 中定义` });
    }
  }
  if (Array.isArray(settings.enabledModels) && providerIndex.size > 0) {
    for (const spec of settings.enabledModels) {
      const idx = String(spec).indexOf("/");
      if (idx <= 0) continue;
      const p = spec.slice(0, idx);
      const m = spec.slice(idx + 1);
      const entry = providerIndex.get(p);
      if (entry && !entry.models.has(m)) {
        issues.push({ level: "warn", scope: "settings.json", message: `enabledModels 中的 "${spec}" 不在 provider "${p}" 清单内` });
      }
    }
  }
}

function checkExtensionsDir(agentDir, issues) {
  const extDir = path.join(agentDir, "extensions");
  if (!fs.existsSync(extDir)) return { count: 0 };
  let count = 0;
  for (const name of fs.readdirSync(extDir)) {
    const full = path.join(extDir, name);
    try {
      if (!fs.statSync(full).isFile()) continue;
    } catch {
      continue;
    }
    if (!/\.(mjs|cjs|js|ts)$/.test(name)) continue;
    count += 1;
    if (/\.(mjs|cjs|js)$/.test(name)) {
      try {
        execSync(`node --check "${full}"`, { stdio: "pipe", timeout: 3000 });
      } catch (err) {
        issues.push({
          level: "error",
          scope: `extensions/${name}`,
          message: `JS 语法检查失败（会导致 Pi 启动崩溃）: ${(err.stderr || err.message).toString().trim().slice(0, 200)}`,
        });
      }
    }
  }
  return { count };
}

function resolveApiKey(rawKey) {
  if (!rawKey || typeof rawKey !== "string") return "";
  if (rawKey.startsWith("$")) return process.env[rawKey.slice(1)] || "";
  if (rawKey.startsWith("!")) {
    return execSync(rawKey.slice(1), { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "pipe"] }).trim();
  }
  return rawKey;
}

async function probeAuth(providerName, providerIndex, timeoutMs) {
  const entry = providerIndex.get(providerName);
  if (!entry) return { ok: false, error: `未在 models.json 找到 provider "${providerName}"` };
  const { prov } = entry;
  if (!prov.baseUrl) return { ok: false, error: `provider "${providerName}" 缺少 baseUrl` };

  let key = "";
  try {
    key = resolveApiKey(prov.apiKey);
  } catch (err) {
    return { ok: false, error: `解析 apiKey 失败: ${err.message}` };
  }

  const url = prov.baseUrl.replace(/\/+$/, "") + "/models";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const headers = {};
    if (key) headers.Authorization = `Bearer ${key}`;
    const res = await fetch(url, { method: "GET", headers, signal: controller.signal });
    const elapsedMs = Date.now() - start;
    if (res.ok) return { ok: true, status: res.status, elapsedMs, url };
    const buf = Buffer.from(await res.arrayBuffer()).subarray(0, MAX_ERR_BODY_BYTES);
    return { ok: false, status: res.status, elapsedMs, url, errorBody: buf.toString("utf8").slice(0, 500) };
  } catch (err) {
    return { ok: false, elapsedMs: Date.now() - start, url, error: err.name === "AbortError" ? `请求超时 (${timeoutMs}ms)` : err.message };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const issues = [];
  const modelsData = readJson(path.join(opts.agentDir, "models.json"), issues);
  const settingsData = readJson(path.join(opts.agentDir, "settings.json"), issues);
  const providerIndex = modelsData ? validateModels(modelsData, issues) : new Map();
  if (settingsData) validateSettings(settingsData, providerIndex, issues);
  const extSummary = checkExtensionsDir(opts.agentDir, issues);

  let authResult = null;
  if (opts.checkAuth) {
    authResult = await probeAuth(opts.checkAuth, providerIndex, opts.timeoutMs);
    if (!authResult.ok) {
      issues.push({ level: "error", scope: `auth:${opts.checkAuth}`, message: authResult.error || `HTTP ${authResult.status}` });
    }
  }

  const errors = issues.filter((i) => i.level === "error").length;
  const warns = issues.filter((i) => i.level === "warn").length;
  const report = {
    agentDir: opts.agentDir,
    providers: providerIndex.size,
    extensionsScanned: extSummary.count,
    errors,
    warnings: warns,
    issues,
    ...(authResult ? { authCheck: { provider: opts.checkAuth, ...authResult } } : {}),
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`[pi-doctor] 目录: ${opts.agentDir}`);
    console.log(`[pi-doctor] Providers: ${providerIndex.size} · 扩展文件: ${extSummary.count} · 错误: ${errors} · 警告: ${warns}`);
    if (authResult) {
      console.log(
        `[pi-doctor] auth check (${opts.checkAuth}): ${authResult.ok ? "OK" : "FAIL"} (${authResult.elapsedMs}ms) ${authResult.url || ""}`,
      );
      if (authResult.errorBody) console.log(`  body: ${authResult.errorBody}`);
    }
    for (const item of issues) {
      console.log(`  [${item.level.toUpperCase()}] ${item.scope}: ${item.message}`);
    }
    if (!issues.length) console.log("  所有检查通过。");
  }

  process.exit(errors > 0 ? 1 : 0);
}

main();
