import { test } from "node:test";
import assert from "node:assert/strict";
import { youtubeVideoUrl } from "../lib/youtube.ts";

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
