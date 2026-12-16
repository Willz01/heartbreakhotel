// server/share-handler.ts
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// src/share-links.ts
var idPattern = /^[A-Za-z0-9_-]{1,128}$/;
function profilePath(uid) {
  return "/profile/" + encodeURIComponent(uid);
}
function storyPath(id, commentId) {
  return "/story/" + encodeURIComponent(id) + (commentId ? "?comment=" + encodeURIComponent(commentId) : "");
}
function readShareRoute(url) {
  if (url.pathname === "/" || url.pathname === "") return { kind: "home" };
  const match = url.pathname.match(/^\/(profile|story)\/([^/]+)\/?$/);
  if (!match) return { kind: "missing" };
  let id;
  try {
    id = decodeURIComponent(match[2]);
  } catch {
    return { kind: "missing" };
  }
  if (!idPattern.test(id)) return { kind: "missing" };
  if (match[1] === "profile") return { kind: "profile", uid: id };
  const commentId = url.searchParams.get("comment") || void 0;
  if (commentId && !idPattern.test(commentId)) return { kind: "missing" };
  return { kind: "story", storyId: id, ...commentId ? { commentId } : {} };
}

// src/starter-stories.ts
var seed = [{
  id: "demo-1",
  title: "He said he needed space. Apparently, her name was Space.",
  body: "Three years together. A shared Netflix account. A plant named Kevin. And all I got was \u201CI need to find myself.\u201D Found him in her Instagram story instead. Anyway, I kept Kevin. \u{1F331}",
  author: "emotionally.unavailable",
  uid: "starter-emotional",
  tag: "The audacity",
  score: 0,
  votes: {},
  comments: [{
    id: "r1",
    body: "Kevin deserves a stable home. You made the right call.",
    author: "certified.overthinker",
    uid: "starter-overthinker"
  }],
  demo: true
}, {
  id: "demo-2",
  title: "I finally deleted the screenshots.",
  body: "Not the photos. Not yet. But the screenshots of the conversations I kept rereading to see where it went wrong. Tiny win. Huge feelings.",
  author: "peachy.again",
  uid: "starter-peachy",
  tag: "Healing era",
  score: 0,
  votes: {},
  comments: [{ id: "r2", body: "Tiny wins count. Proud of you, stranger.", author: "soft.heart", uid: "starter-soft" }],
  demo: true
}, {
  id: "demo-3",
  title: "Is liking your ex\u2019s story a federal crime?",
  body: "Asking for a friend. The friend is me. It was from 2022. I would like to enter witness protection immediately.",
  author: "delulu.deluxe",
  uid: "starter-delulu",
  tag: "It\u2019s complicated",
  score: 0,
  votes: {},
  comments: [],
  demo: true
}, {
  id: "demo-4",
  title: "Plot twist: the love of my life is my life.",
  body: "Took myself to dinner. Ordered dessert. Didn\u2019t have to explain why I was quiet. Starting to think being alone and being lonely are very different things.",
  author: "main.character",
  uid: "starter-main",
  tag: "Self-love club",
  score: 0,
  votes: {},
  comments: [],
  demo: true
}];

// src/starter-authors.ts
var starterAuthors = [
  { id: "starter-emotional", name: "emotionally.unavailable", avatar: 0, bio: "Recovering overthinker. Keeping the plant, losing the baggage." },
  { id: "starter-peachy", name: "peachy.again", avatar: 3, bio: "One tiny win at a time. Learning to choose myself." },
  { id: "starter-delulu", name: "delulu.deluxe", avatar: 1, bio: "Professional plot-twist collector. Retired from checking their stories. Mostly." },
  { id: "starter-main", name: "main.character", avatar: 2, bio: "Taking myself on dates and romanticising the little things." },
  { id: "starter-overthinker", name: "certified.overthinker", avatar: 4, bio: "Here for a good debrief and a very specific playlist." },
  { id: "starter-soft", name: "soft.heart", avatar: 3, bio: "A little encouragement for whoever needs it today." }
];
var starterAuthor = (id) => starterAuthors.find((author) => author.id === id);

// server/share-preview.ts
var siteOrigin = "https://heartbreakhotel.vercel.app";
var fallback = {
  title: "Heartbreak Hotel \u2014 Bad at love? Great company.",
  description: "A little messy. A lot of heart. Share your story, find your people, and check into Heartbreak Hotel.",
  url: siteOrigin + "/",
  type: "website"
};
var clean = (value, limit) => (value || "").replace(/\s+/g, " ").trim().slice(0, limit);
var escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
var readPublicDocument = async (collection, id) => {
  try {
    const response = await fetch(`https://firestore.googleapis.com/v1/projects/heartbreakhotel-hbh/databases/(default)/documents/${collection}/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(2500) });
    if (!response.ok) {
      if (response.status !== 404) console.warn("share-preview: public read unavailable", response.status);
      return null;
    }
    const document = await response.json();
    return Object.fromEntries(Object.entries(document.fields || {}).flatMap(([key, value]) => {
      const stringValue = value?.stringValue;
      return typeof stringValue === "string" ? [[key, stringValue]] : [];
    }));
  } catch {
    console.warn("share-preview: public read failed");
    return null;
  }
};
async function resolvePreview(url, read = readPublicDocument) {
  const route = readShareRoute(url);
  if (route.kind === "home" || route.kind === "missing") return { ...fallback };
  if (route.kind === "profile") {
    const profile = starterAuthor(route.uid) || await read("publicProfiles", route.uid);
    return {
      ...fallback,
      url: siteOrigin + profilePath(route.uid),
      ...profile?.name ? { title: `${clean(profile.name, 80)} \u2014 Heartbreak Hotel`, description: clean(profile.bio, 240) || "Meet this guest at Heartbreak Hotel. A little messy. A lot of heart.", type: "profile" } : {}
    };
  }
  const starter = seed.find((story2) => story2.id === route.storyId);
  const story = starter || await read("stories", route.storyId);
  const result = { ...fallback, url: siteOrigin + storyPath(route.storyId, route.commentId) };
  if (!story?.title || !story.body) return result;
  result.title = `${clean(story.title, 140)} \u2014 Heartbreak Hotel`;
  result.description = clean(story.body, 240);
  result.type = "article";
  if (route.commentId) {
    const bundledComment = starter?.comments.find((reply) => reply.id === route.commentId);
    const comment = bundledComment || await read("comments", route.commentId);
    if (comment && (bundledComment || "storyId" in comment && comment.storyId === route.storyId) && comment.body) {
      result.title = `${clean(comment.author, 80) || "A guest"} replied \u2014 Heartbreak Hotel`;
      result.description = clean(comment.body, 240);
    }
  }
  return result;
}
function renderPreview(html, preview) {
  const fields = {
    description: preview.description,
    "og:title": preview.title,
    "og:description": preview.description,
    "og:url": preview.url,
    "og:type": preview.type,
    "twitter:title": preview.title,
    "twitter:description": preview.description
  };
  return html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(preview.title)}</title>`).replace(/<meta (name|property)="([^"]+)" content="[^"]*"\s*\/?\s*>/g, (tag, attribute, key) => key in fields ? `<meta ${attribute}="${key}" content="${escapeHtml(fields[key])}"/>` : tag).replace(/<link rel="canonical" href="[^"]*"\s*\/?\s*>/, () => `<link rel="canonical" href="${escapeHtml(preview.url)}"/>`);
}

// server/share-handler.ts
var shell;
async function GET(request) {
  const incoming = new URL(request.url);
  const url = new URL(siteOrigin);
  url.pathname = incoming.searchParams.get("path") || incoming.pathname;
  const comment = incoming.searchParams.get("comment");
  if (comment) url.searchParams.set("comment", comment);
  try {
    shell ||= readFile(join(process.cwd(), "dist", "index.html"), "utf8");
    const [html, preview] = await Promise.all([shell, resolvePreview(url)]);
    return new Response(renderPreview(html, preview), { headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=60",
      "X-Content-Type-Options": "nosniff"
    } });
  } catch {
    shell = void 0;
    console.error("share-preview: app shell unavailable");
    return Response.redirect(siteOrigin + "/", 302);
  }
}
export {
  GET
};
