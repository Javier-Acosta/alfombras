import { test } from "node:test";
import assert from "node:assert/strict";
import { youtubeVideoUrl } from "../lib/youtube.ts";
import { referenceLink } from "../lib/reference-link.ts";

test("normaliza enlaces de videos de YouTube", () => {
  const expected = "https://www.youtube.com/watch?v=zsnuCkecK0Y";
  for (const value of [
    expected,
    " https://youtu.be/zsnuCkecK0Y?si=abc ",
    "https://m.youtube.com/watch?v=zsnuCkecK0Y&t=5",
    "https://www.youtube.com/shorts/zsnuCkecK0Y",
  ])
    assert.equal(youtubeVideoUrl(value), expected);
});
test("los enlaces de referencia admiten Instagram, YouTube y otros sitios HTTPS", () => {
  assert.deepEqual(referenceLink("https://www.instagram.com/reel/ejemplo/"), {
    href: "https://www.instagram.com/reel/ejemplo/",
    kind: "instagram",
  });
  assert.deepEqual(referenceLink("https://youtu.be/zsnuCkecK0Y"), {
    href: "https://www.youtube.com/watch?v=zsnuCkecK0Y",
    kind: "youtube",
  });
  assert.deepEqual(referenceLink("https://ejemplo.org/historia"), {
    href: "https://ejemplo.org/historia",
    kind: "external",
  });
  for (const value of [
    "",
    "javascript:alert(1)",
    "data:text/html,ejemplo",
    "http://ejemplo.org",
    "https://user:password@ejemplo.org",
    "https://ejemplo.org/" + "a".repeat(2048),
  ])
    assert.equal(referenceLink(value), undefined);
});
test("no muestra botones sin video ni admite destinos ajenos o enlaces incompletos", () => {
  for (const value of [
    undefined,
    "",
    " ",
    "javascript:alert(1)",
    "http://www.youtube.com/watch?v=zsnuCkecK0Y",
    "https://youtube.com.evil.test/watch?v=zsnuCkecK0Y",
    "https://www.youtube.com@evil.test/watch?v=zsnuCkecK0Y",
    "https://user:pass@www.youtube.com/watch?v=zsnuCkecK0Y",
    "https://www.youtube.com/playlist?list=123",
    "https://www.youtube.com/watch?v=123",
  ])
    assert.equal(youtubeVideoUrl(value), undefined);
});
