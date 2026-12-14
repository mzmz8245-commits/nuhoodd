import webPush from "web-push";

type Category =
  | "worship"
  | "academics"
  | "fitness"
  | "routine"
  | "projects"
  | "motivation";
type Language = "ar" | "en";
type Subscription = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};
type SubscriptionRow = {
  id: string;
  endpoint: string;
  subscription: unknown;
};

const PAGE_SIZE = 250;
const SEND_CONCURRENCY = 10;
const GEMINI_MODEL = "gemini-3.5-flash-lite";
const CATEGORY_LABELS: Record<Category, { ar: string; en: string }> = {
  worship: {
    ar: "العبادات وتذكير صلاة العصر",
    en: "worship and the Asr prayer",
  },
  academics: { ar: "الدراسة والتركيز", en: "study and focus" },
  fitness: { ar: "النادي والنشاط البدني", en: "fitness and exercise" },
  routine: { ar: "الروتين والعادات اليومية", en: "daily routines and habits" },
  projects: { ar: "المشاريع والإنجاز", en: "projects and progress" },
  motivation: { ar: "التحفيز العام", en: "general motivation" },
};
const FALLBACK_MESSAGES: Record<Category, Record<Language, string[]>> = {
  worship: {
    ar: [
      "تفقّد وقت العصر المحلي وخذ لحظة هادئة للعبادة.",
      "اجعل للصلاة مساحة من السكينة في يومك، وتحقق من وقت العصر حسب موقعك.",
      "تذكير لطيف: راجع وقت العصر في تقويمك وخذ استراحة قصيرة.",
    ],
    en: [
      "Check your local Asr time and take a quiet moment for worship.",
      "Make room for a peaceful prayer break and check your local Asr time.",
      "A gentle reminder to check your local prayer timetable.",
    ],
  },
  academics: {
    ar: [
      "اختر مهمة دراسية واحدة وابدأ بها لجلسة تركيز قصيرة.",
      "خطوة صغيرة في الدراسة اليوم تصنع فرقاً مع الاستمرار.",
      "رتّب أولويتك الدراسية وابدأ بأبسط خطوة.",
    ],
    en: [
      "Choose one study task and start with a short focus session.",
      "A small study step today adds up with consistency.",
      "Set one study priority and begin with the simplest next step.",
    ],
  },
  fitness: {
    ar: [
      "اختر حركة تناسب طاقتك اليوم، ولو كانت جولة مشي قصيرة.",
      "حافظ على نشاطك بخطوة صحية بسيطة تناسب يومك.",
      "تفقّد خطتك الرياضية واختر تمرينك التالي بهدوء.",
    ],
    en: [
      "Choose movement that fits your energy today, even a short walk.",
      "Keep active with one small healthy step that suits your day.",
      "Check your training plan and choose your next exercise.",
    ],
  },
  routine: {
    ar: [
      "عد إلى روتينك بخطوة واحدة بسيطة وواضحة.",
      "اختر عادة صغيرة تود الالتزام بها اليوم.",
      "دقيقة لترتيب أولوياتك قد تجعل بقية اليوم أهدأ.",
    ],
    en: [
      "Return to your routine with one small, clear step.",
      "Choose one small habit to stay consistent with today.",
      "A minute to organize your priorities can make the day calmer.",
    ],
  },
  projects: {
    ar: [
      "حدّد أصغر خطوة تالية في مشروعك وابدأ بها.",
      "تقدّم مشروعك يبدأ بمهمة واضحة؛ اختر واحدة الآن.",
      "أنجز جزءاً صغيراً اليوم، فالتقدم يتراكم.",
    ],
    en: [
      "Pick the smallest next step in your project and get started.",
      "Project progress starts with a clear task; choose one now.",
      "Make a little progress today; small steps add up.",
    ],
  },
  motivation: {
    ar: [
      "خطوة هادئة إلى الأمام تظل تقدماً؛ ابدأ بما تستطيع.",
      "لا تحتاج إلى إنجاز كل شيء الآن؛ خطوة واحدة تكفي للبداية.",
      "امنح نفسك بداية جديدة اليوم، ولو بخطوة صغيرة.",
    ],
    en: [
      "A steady step forward is progress; begin with what you can.",
      "You do not need to do everything now; one step is enough to start.",
      "Give yourself a fresh start today, even with one small step.",
    ],
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCategory(value: unknown): value is Category {
  return typeof value === "string" && Object.hasOwn(CATEGORY_LABELS, value);
}

function isLanguage(value: unknown): value is Language {
  return value === "ar" || value === "en";
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function isAllowedPushEndpoint(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      (!url.port || url.port === "443") && (
        host === "fcm.googleapis.com" ||
        host === "web.push.apple.com" ||
        host.endsWith(".push.apple.com") ||
        host === "push.services.mozilla.com" ||
        host.endsWith(".push.services.mozilla.com") ||
        host.endsWith(".notify.windows.com")
      );
  } catch {
    return false;
  }
}

function parseSubscription(row: SubscriptionRow): Subscription | null {
  if (!isAllowedPushEndpoint(row.endpoint) || !isRecord(row.subscription)) {
    return null;
  }
  const value = row.subscription;
  if (
    value.endpoint !== row.endpoint ||
    !isRecord(value.keys) ||
    typeof value.keys.p256dh !== "string" ||
    typeof value.keys.auth !== "string"
  ) {
    return null;
  }
  return {
    endpoint: row.endpoint,
    keys: { p256dh: value.keys.p256dh, auth: value.keys.auth },
  };
}

function pushStatusCode(error: unknown): number | undefined {
  if (!isRecord(error) || typeof error.statusCode !== "number") {
    return undefined;
  }
  return error.statusCode;
}

async function generateMessage(
  category: Category,
  language: Language,
  apiKey: string,
): Promise<{ text: string; source: "gemini" | "fallback" }> {
  const randomToken = crypto.randomUUID();
  const prompt = language === "ar"
    ? `اكتب تذكيراً قصيراً جداً (جملة واحدة) ولطيفاً عن ${
      CATEGORY_LABELS[category].ar
    }. اجعله جديداً ومتنوعاً ولا تدّع معرفة وقت الصلاة الفعلي. معرّف التنويع: ${randomToken}. أعد نص الإشعار فقط.`
    : `Write one very short, kind, fresh and varied reminder about ${
      CATEGORY_LABELS[category].en
    }. Do not claim to know the actual prayer time. Variation token: ${randomToken}. Return only the notification text.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${
        encodeURIComponent(apiKey)
      }`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.9, maxOutputTokens: 100 },
        }),
      },
    );
    if (response.ok) {
      const data: unknown = await response.json();
      if (isRecord(data) && Array.isArray(data.candidates)) {
        const candidate = data.candidates[0];
        if (isRecord(candidate) && isRecord(candidate.content)) {
          const parts = candidate.content.parts;
          if (Array.isArray(parts)) {
            const text = parts
              .flatMap((part) =>
                isRecord(part) && typeof part.text === "string"
                  ? [part.text]
                  : []
              )
              .join(" ")
              .replace(/\s+/g, " ")
              .trim()
              .slice(0, 220);
            if (text) return { text, source: "gemini" };
          }
        }
      }
    } else {
      console.error(
        "Gemini notification generation returned HTTP",
        response.status,
      );
    }
  } catch {
    console.error(
      "Gemini notification generation failed; using local fallback.",
    );
  }

  const choices = FALLBACK_MESSAGES[category][language];
  const randomBytes = crypto.getRandomValues(new Uint32Array(1));
  return {
    text: choices[randomBytes[0] % choices.length],
    source: "fallback",
  };
}

async function fetchSubscriptionPage(
  supabaseUrl: string,
  serviceRoleKey: string,
  offset: number,
): Promise<SubscriptionRow[]> {
  const url = new URL("/rest/v1/push_subscriptions", supabaseUrl);
  url.searchParams.set("select", "id,endpoint,subscription");
  url.searchParams.set("order", "id.asc");
  url.searchParams.set("limit", String(PAGE_SIZE));
  url.searchParams.set("offset", String(offset));
  const response = await fetch(url, {
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
    },
  });
  if (!response.ok) {
    console.error("Failed to read push subscriptions; HTTP", response.status);
    throw new Error("Unable to read push subscriptions.");
  }
  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Invalid push subscriptions response.");
  }
  return data.map((row): SubscriptionRow => {
    if (
      !isRecord(row) ||
      typeof row.id !== "string" ||
      typeof row.endpoint !== "string" ||
      !("subscription" in row)
    ) {
      throw new Error("Invalid push subscription record.");
    }
    return {
      id: row.id,
      endpoint: row.endpoint,
      subscription: row.subscription,
    };
  });
}

async function deleteExpiredSubscription(
  supabaseUrl: string,
  serviceRoleKey: string,
  id: string,
): Promise<boolean> {
  const url = new URL("/rest/v1/push_subscriptions", supabaseUrl);
  url.searchParams.set("id", `eq.${id}`);
  const response = await fetch(url, {
    method: "DELETE",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
    },
  });
  if (!response.ok) {
    console.error(
      "Failed to delete an expired push subscription; HTTP",
      response.status,
    );
    return false;
  }
  return true;
}

async function sendToSubscription(
  row: SubscriptionRow,
  payload: string,
): Promise<"sent" | "expired" | "failed"> {
  const subscription = parseSubscription(row);
  if (!subscription) {
    console.error("Skipped an invalid or unsupported push subscription.");
    return "failed";
  }
  try {
    await webPush.sendNotification(subscription, payload, {
      TTL: 60 * 60,
      urgency: "normal",
    });
    return "sent";
  } catch (error) {
    const status = pushStatusCode(error);
    if (status === 404 || status === 410) return "expired";
    console.error("Push delivery failed; status", status ?? "unknown");
    return "failed";
  }
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (request: Request): Promise<Response> => {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
  const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  const vapidSubject = Deno.env.get("VAPID_SUBJECT");
  const triggerSecret = Deno.env.get("PUSH_TRIGGER_SECRET");
  if (
    !supabaseUrl ||
    !serviceRoleKey ||
    !geminiApiKey ||
    !vapidPublicKey ||
    !vapidPrivateKey ||
    !vapidSubject ||
    !triggerSecret
  ) {
    return jsonResponse({ error: "Push service is not configured." }, 503);
  }

  const suppliedSecret = request.headers.get("x-push-trigger-secret") ?? "";
  if (!constantTimeEqual(suppliedSecret, triggerSecret)) {
    return jsonResponse({ error: "Unauthorized." }, 401);
  }

  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return jsonResponse({ error: "Expected a JSON request body." }, 400);
  }
  const requestedCategory =
    isRecord(requestBody) && requestBody.category === "asr"
      ? "worship"
      : isRecord(requestBody)
      ? requestBody.category
      : undefined;
  if (!isCategory(requestedCategory)) {
    return jsonResponse({
      error:
        "category must be asr, worship, academics, fitness, routine, projects, or motivation.",
    }, 400);
  }
  const category = requestedCategory;
  const language = isRecord(requestBody) && isLanguage(requestBody.language)
    ? requestBody.language
    : "ar";

  try {
    webPush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
    const message = await generateMessage(category, language, geminiApiKey);
    const payload = JSON.stringify({
      title: CATEGORY_LABELS[category][language],
      body: message.text,
      tag: `nuhood-${category}`,
      url: "/",
    });
    let sent = 0;
    let failed = 0;
    let expired = 0;
    const expiredIds: string[] = [];

    for (let offset = 0;; offset += PAGE_SIZE) {
      const rows = await fetchSubscriptionPage(
        supabaseUrl,
        serviceRoleKey,
        offset,
      );
      if (rows.length === 0) break;

      for (let index = 0; index < rows.length; index += SEND_CONCURRENCY) {
        const batch = rows.slice(index, index + SEND_CONCURRENCY);
        const results = await Promise.all(
          batch.map((row) => sendToSubscription(row, payload)),
        );
        results.forEach((result, batchIndex) => {
          if (result === "sent") sent += 1;
          else if (result === "expired") {
            expired += 1;
            expiredIds.push(batch[batchIndex].id);
          } else failed += 1;
        });
      }

      if (rows.length < PAGE_SIZE) break;
    }

    let removed = 0;
    for (let index = 0; index < expiredIds.length; index += SEND_CONCURRENCY) {
      const batch = expiredIds.slice(index, index + SEND_CONCURRENCY);
      const results = await Promise.all(
        batch.map((id) =>
          deleteExpiredSubscription(supabaseUrl, serviceRoleKey, id)
        ),
      );
      removed += results.filter(Boolean).length;
      failed += results.filter((result) => !result).length;
    }

    return jsonResponse({
      category,
      language,
      message: message.text,
      messageSource: message.source,
      sent,
      failed,
      expired,
      removed,
    });
  } catch (error) {
    console.error(
      "Push notification run failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return jsonResponse({ error: "Push notification run failed." }, 500);
  }
});
