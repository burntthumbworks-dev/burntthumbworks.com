#!/usr/bin/env node
/**
 * Burnt Thumb Works — Automated Grimoire Project Sync
 * Zero external dependencies (Node 18+ built-in fetch).
 *
 * Pulls ONLY public-safe artifacts from individual project GitHub repos:
 *   1. grimoire-manifest.json (stage, version, public dev notes, online URL)
 *   2. Video previews (.mp4 / .webm) + posters into /assets/previews/
 *   3. Playable browser demos/slices for explicitly allowed projects only
 *
 * STRICT SAFETY RULE:
 *   NEVER copies installers, executables, archives, or private source code.
 *
 * Usage:
 *   GH_SYNC_TOKEN=<pat> node scripts/sync-projects.mjs [--only=<slug>] [--dry-run]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "sync-config.json");
const DATA_PATH = path.join(ROOT, "data", "projects.json");

const args = process.argv.slice(2);
const onlyArg = args.find((a) => a.startsWith("--only="));
const ONLY_SLUG = onlyArg ? onlyArg.split("=")[1].trim() : "";
const DRY_RUN = args.includes("--dry-run");
const TOKEN = process.env.GH_SYNC_TOKEN || process.env.GITHUB_TOKEN || "";

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
const blockedExts = new Set((config.blockedExtensions || []).map((e) => e.toLowerCase()));
const blockedDemoFilenames = new Set(
  (config.blockedDemoFilenames || [
    "manifest.webmanifest",
    "site.webmanifest",
    "sw.js",
    "service-worker.js",
    "serviceworker.js",
    "registerSW.js"
  ]).map((n) => n.toLowerCase())
);
const allowedWebExts = new Set([
  ".html", ".htm", ".css", ".js", ".mjs", ".json", ".svg", ".png", ".jpg",
  ".jpeg", ".webp", ".gif", ".ico", ".woff", ".woff2", ".ttf", ".otf",
  ".mp3", ".ogg", ".wav", ".mp4", ".webm", ".glb", ".gltf", ".bin", ".wasm", ".txt"
]);

const DEMO_SW_CLEANUP_SNIPPET =
  "<script>if('serviceWorker'in navigator){navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister();});}).catch(function(){});}if('caches'in window){caches.keys().then(function(ks){ks.forEach(function(k){caches.delete(k);});}).catch(function(){});}</script>";

function isBlockedDemoPwaFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const base = path.basename(filePath).toLowerCase();
  if (ext === ".webmanifest") return true;
  if (blockedDemoFilenames.has(base)) return true;
  if (/^workbox-[^/\\]+\.js$/i.test(base)) return true;
  return false;
}

function isSafeWebFile(filePath) {
  if (isBlockedDemoPwaFile(filePath)) return false;
  const ext = path.extname(filePath).toLowerCase();
  if (blockedExts.has(ext)) return false;
  return allowedWebExts.has(ext);
}

// Keep browser-playable demos strictly non-installable and clear any stale cached SWs.
function sanitizeDemoHtml(html) {
  let out = html.replace(/[ \t]*<link\b[^>]*\brel=["']manifest["'][^>]*>\s*\r?\n?/gi, "");
  out = out.replace(
    /[ \t]*<script\b[^>]*>[^<]{0,600}navigator\.serviceWorker\.register\([^<]{0,600}<\/script>\s*\r?\n?/gi,
    ""
  );
  if (!out.includes("navigator.serviceWorker.getRegistrations") && /<\/head>/i.test(out)) {
    out = out.replace(/<\/head>/i, `  ${DEMO_SW_CLEANUP_SNIPPET}\n</head>`);
  }
  return out;
}

function ghHeaders(accept = "application/vnd.github+json") {
  const headers = {
    "User-Agent": "burnt-thumb-works-grimoire-sync",
    "Accept": accept,
    "X-GitHub-Api-Version": "2022-11-28"
  };
  if (TOKEN) headers["Authorization"] = `Bearer ${TOKEN}`;
  return headers;
}

async function ghJson(url) {
  const res = await fetch(url, { headers: ghHeaders() });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}`);
  }
  return res.json();
}

async function ghRawBuffer(repo, branch, repoPath) {
  const encodedPath = repoPath.split("/").map(encodeURIComponent).join("/");
  const url = `https://api.github.com/repos/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: ghHeaders("application/vnd.github.raw+json") });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`GitHub raw ${res.status} for ${repo}/${repoPath}`);
  }
  const ab = await res.arrayBuffer();
  return Buffer.from(ab);
}

async function syncDirectoryTree(repo, branch, sourceDir, destRelDir) {
  const treeUrl = `https://api.github.com/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`;
  const tree = await ghJson(treeUrl);
  if (!tree || !Array.isArray(tree.tree)) return 0;

  const cleanSource = (sourceDir || "").replace(/^\/+|\/+$/g, "");
  const prefix = cleanSource ? cleanSource + "/" : "";
  const files = tree.tree.filter((item) => {
    if (item.type !== "blob") return false;
    if (prefix && !item.path.startsWith(prefix)) return false;
    if (!prefix && item.path === "grimoire-manifest.json") return false;
    return isSafeWebFile(item.path);
  });

  if (files.length === 0) return 0;

  const destRoot = path.join(ROOT, destRelDir);
  if (!DRY_RUN) {
    fs.rmSync(destRoot, { recursive: true, force: true });
    fs.mkdirSync(destRoot, { recursive: true });
  }

  let copied = 0;
  for (const item of files) {
    const rel = item.path.slice(prefix.length);
    if (!rel || rel.includes("..")) continue;
    const outPath = path.join(destRoot, rel);
    if (!DRY_RUN) {
      const buf = await ghRawBuffer(repo, branch, item.path);
      if (!buf) continue;
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      if (/\.html?$/i.test(rel)) {
        fs.writeFileSync(outPath, sanitizeDemoHtml(buf.toString("utf8")), "utf8");
      } else {
        fs.writeFileSync(outPath, buf);
      }
    }
    copied++;
  }
  return copied;
}

async function syncFirstMatchingAsset(repo, branch, candidatePaths, destRelPath) {
  for (const candidate of candidatePaths || []) {
    if (!isSafeWebFile(candidate)) continue;
    const buf = await ghRawBuffer(repo, branch, candidate);
    if (!buf) continue;
    const destExt = path.extname(candidate).toLowerCase() || path.extname(destRelPath);
    const finalRel = destRelPath.replace(/\.[^.]+$/, destExt);
    const outPath = path.join(ROOT, finalRel);
    if (!DRY_RUN) {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, buf);
    }
    return "/" + finalRel.replace(/\\/g, "/");
  }
  return null;
}

// Local public-safe manifest fallback (scripts/manifests/<slug>.json).
// Used when a project repo has no grimoire-manifest.json of its own; a remote manifest always wins.
function loadLocalManifest(slug) {
  if (!config.localManifestDir) return null;
  const p = path.join(ROOT, config.localManifestDir, `${slug}.json`);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch (err) {
    console.warn(`[sync] Local manifest parse skipped for ${slug}: ${err.message}`);
    return null;
  }
}

function checkLocalPreviewExists(srcPath) {
  if (!srcPath) return false;
  const rel = srcPath.replace(/^\/+/, "");
  return fs.existsSync(path.join(ROOT, rel));
}

async function run() {
  const existing = fs.existsSync(DATA_PATH)
    ? JSON.parse(fs.readFileSync(DATA_PATH, "utf8"))
    : { schemaVersion: 1, syncedAt: new Date().toISOString(), projects: {} };

  const targets = ONLY_SLUG
    ? config.projects.filter((p) => p.slug === ONLY_SLUG)
    : config.projects;

  if (targets.length === 0) {
    console.error(`No matching project slug in sync-config.json for "${ONLY_SLUG}".`);
    process.exit(1);
  }

  for (const proj of targets) {
    const current = existing.projects[proj.slug] || {
      slug: proj.slug,
      title: proj.slug,
      stage: proj.stage,
      distribution: proj.distribution
    };

    console.log(`[sync] Checking ${proj.slug} (${proj.repo}@${proj.branch})...`);

    let repoInfo = null;
    try {
      repoInfo = await ghJson(`https://api.github.com/repos/${proj.repo}`);
    } catch (err) {
      console.warn(`[sync] Skipping ${proj.slug}: ${err.message}`);
      continue;
    }

    if (!repoInfo) {
      console.warn(`[sync] Repo ${proj.repo} not reachable (missing or requires GH_SYNC_TOKEN). Keeping current ledger.`);
      if (current.videoPreview) {
        current.videoPreview.available = checkLocalPreviewExists(current.videoPreview.src);
      }
      existing.projects[proj.slug] = current;
      continue;
    }

    // 1. Pull optional public-safe grimoire-manifest.json (main -> demoBranch -> local manifest)
    let manifest = null;
    if (proj.manifestPath) {
      for (const ref of [proj.branch, proj.demoBranch].filter(Boolean)) {
        try {
          const raw = await ghRawBuffer(proj.repo, ref, proj.manifestPath);
          if (raw) {
            manifest = JSON.parse(raw.toString("utf8"));
            break;
          }
        } catch (err) {
          console.warn(`[sync] Manifest parse skipped for ${proj.slug} (${ref}): ${err.message}`);
        }
      }
    }
    if (!manifest) {
      manifest = loadLocalManifest(proj.slug);
      if (manifest) console.log(`[sync] Using local manifest for ${proj.slug}`);
    }

    // 2. Sync playable demo / live slice ONLY when distribution permits it
    //    Check dedicated demoBranch root first (e.g. orphan 'web-demo' branch built by CI),
    //    then fall back to prebuilt directories on the primary branch.
    if (
      (proj.distribution === "playable-demo" || proj.distribution === "video-preview-and-live-slice") &&
      proj.demoDestDir &&
      (!manifest || manifest.syncLiveSlice !== false)
    ) {
      let syncedDemo = false;
      if (proj.demoBranch) {
        const count = await syncDirectoryTree(proj.repo, proj.demoBranch, "", proj.demoDestDir);
        if (count > 0) {
          console.log(`[sync] Synced ${count} web slice files for ${proj.slug} from ${proj.demoBranch} branch`);
          syncedDemo = true;
        }
      }
      if (!syncedDemo) {
        for (const candidateDir of proj.demoSourceDirs || []) {
          const count = await syncDirectoryTree(proj.repo, proj.branch, candidateDir, proj.demoDestDir);
          if (count > 0) {
            console.log(`[sync] Synced ${count} web slice files for ${proj.slug} from ${candidateDir}/`);
            break;
          }
        }
      }
    }

    // 3. Sync video preview + optional poster (always safe media only)
    const syncedVideo = await syncFirstMatchingAsset(proj.repo, proj.branch, proj.videoSourcePaths, proj.videoDestPath);
    const syncedPoster = await syncFirstMatchingAsset(proj.repo, proj.branch, proj.posterSourcePaths, proj.posterDestPath);

    // 4. Merge public-safe metadata (never expose private repo URLs or installer links)
    const pushedDate = (repoInfo.pushed_at || new Date().toISOString()).slice(0, 10);
    const videoSrc = syncedVideo || (current.videoPreview && current.videoPreview.src) || `/${proj.videoDestPath}`;
    const videoPoster = syncedPoster || (current.videoPreview && current.videoPreview.poster) || "";

    const updated = {
      ...current,
      stage: (manifest && manifest.stage) || proj.stage || current.stage,
      stageDetail: (manifest && manifest.stageDetail) || current.stageDetail,
      distribution: proj.distribution,
      version: (manifest && manifest.version) || current.version || proj.stage,
      updatedAt: (manifest && manifest.updatedAt) || pushedDate,
      latestNote: (manifest && manifest.latestNote) || current.latestNote,
      videoPreview: {
        available: Boolean(syncedVideo) || checkLocalPreviewExists(videoSrc),
        src: videoSrc,
        poster: videoPoster,
        caption: (manifest && manifest.videoCaption) || (current.videoPreview && current.videoPreview.caption) || `${current.title} — Preview`
      },
      recentUpdates:
        manifest && Array.isArray(manifest.recentUpdates) && manifest.recentUpdates.length > 0
          ? manifest.recentUpdates.slice(0, 4).map((u) => ({
              date: String(u.date || pushedDate).slice(0, 10),
              summary: String(u.summary || "").trim()
            }))
          : current.recentUpdates || []
    };

    // Allow utilities (Garden Sage / Pantry Panda) to switch smoothly to their live online URL once launched
    if (proj.distribution === "video-preview") {
      updated.liveSliceUrl = null;
      updated.liveSliceLabel = null;
    } else if (manifest && typeof manifest.liveSiteUrl === "string" && /^https:\/\//i.test(manifest.liveSiteUrl)) {
      updated.liveSliceUrl = manifest.liveSiteUrl;
      updated.liveSliceLabel = manifest.liveSiteLabel || "Open Online";
    } else if (manifest && manifest.liveSliceUrl === null) {
      updated.liveSliceUrl = null;
      updated.liveSliceLabel = null;
    }

    existing.projects[proj.slug] = updated;
  }

  existing.syncedAt = new Date().toISOString();

  if (!DRY_RUN) {
    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify(existing, null, 2) + "\n", "utf8");
    console.log(`[sync] Updated ${path.relative(ROOT, DATA_PATH)}`);
  } else {
    console.log("[sync] Dry run complete — no files written.");
  }
}

run().catch((err) => {
  console.error("[sync] Fatal error:", err);
  process.exit(1);
});
