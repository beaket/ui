/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Skeleton, type SkeletonProps } from "./skeleton";

test("Skeleton exposes loading status", () => {
  assert.match(renderToStaticMarkup(<Skeleton />), /role="status"/);
});

test("Skeleton props type is exported and forwards div props", () => {
  const props: SkeletonProps = { className: "h-4 w-24", id: "sk" };
  assert.match(renderToStaticMarkup(<Skeleton {...props} />), /id="sk"/);
});
