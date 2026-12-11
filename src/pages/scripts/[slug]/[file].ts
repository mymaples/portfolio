import type { APIRoute, GetStaticPaths } from "astro";
import { getCases } from "../../../lib/cases";
import { SCRIPT_CONTENT_TYPE } from "../../../lib/script-headers";

/**
 * Writes each Case's Script, byte for byte, next to its page
 * (`/scripts/<slug>/<file>`) for the page's Download link.
 */
export const getStaticPaths = (() =>
  getCases().map((item) => ({
    params: { slug: item.slug, file: item.script.fileName },
    props: { bytes: item.script.bytes },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ bytes: Uint8Array }> = ({ props }) =>
  new Response(props.bytes as Uint8Array<ArrayBuffer>, {
    headers: { "Content-Type": SCRIPT_CONTENT_TYPE },
  });
