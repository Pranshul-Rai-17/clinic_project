// Stand-in for Cloudflare's Siteverify service. For the test scripts only: nothing the
// server uses may import it. The real check in utils/turnstile.js still runs on top of it.
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

// Cloudflare's published test values. Its test keys always report example.com.
export const TEST_TOKEN = "XXXX.DUMMY.TOKEN.XXXX";
export const TEST_SECRET = "1x0000000000000000000000000000000AA";
export const TEST_HOSTNAME = "example.com";

/** Answers Siteverify calls inside this process. Set `reply` to change the answer. */
export function fakeTurnstile() {
  process.env.TURNSTILE_SECRET_KEY = TEST_SECRET;
  process.env.TURNSTILE_ALLOWED_HOSTNAMES = TEST_HOSTNAME;

  const realFetch = globalThis.fetch;
  const state = { calls: [], reply: null };

  globalThis.fetch = async (url, options) => {
    if (String(url) !== SITEVERIFY_URL) return realFetch(url, options);

    const sent = JSON.parse(options.body);
    state.calls.push(sent);
    if (state.reply) return state.reply(options);

    return Response.json(
      sent.secret === TEST_SECRET && sent.response === TEST_TOKEN
        ? { success: true, hostname: TEST_HOSTNAME, "error-codes": [] }
        : { success: false, "error-codes": ["invalid-input-response"] }
    );
  };

  return state;
}
