var __defProp = Object.defineProperty;
var __export = (target, all2) => {
  for (var name in all2)
    __defProp(target, name, { get: all2[name], enumerable: true });
};

// node_modules/@mycroblog/mykit/dist/index.js
var dist_exports = {};
__export(dist_exports, {
  EventStreamParser: () => EventStreamParser,
  HeartbeatTimeoutError: () => HeartbeatTimeoutError,
  NetworkError: () => NetworkError,
  NotEventStreamError: () => NotEventStreamError,
  OAuthError: () => OAuthError,
  ProblemError: () => ProblemError,
  RefreshingTokenSource: () => RefreshingTokenSource,
  all: () => all,
  apiBasePath: () => apiBasePath,
  codeChallenge: () => codeChallenge,
  createClient: () => createClient2,
  defaultHeartbeatTimeout: () => defaultHeartbeatTimeout,
  exchange: () => exchange,
  idempotencyKeyOperations: () => idempotencyKeyOperations,
  newCodeVerifier: () => newCodeVerifier,
  problemFromResponse: () => problemFromResponse,
  problemTypeAboutBlank: () => problemTypeAboutBlank,
  runStream: () => runStream,
  staticToken: () => staticToken,
  tokenPath: () => tokenPath,
  uploadMedia: () => uploadMedia,
  writesSentWithoutIdempotencyKey: () => writesSentWithoutIdempotencyKey,
  writesWithoutIdempotencyKey: () => writesWithoutIdempotencyKey
});

// node_modules/openapi-fetch/dist/index.mjs
var PATH_PARAM_RE = /\{[^{}]+\}/g;
var supportsRequestInitExt = () => {
  return typeof process === "object" && Number.parseInt(process?.versions?.node?.substring(0, 2)) >= 18 && process.versions.undici;
};
function randomID() {
  return Math.random().toString(36).slice(2, 11);
}
function createClient(clientOptions) {
  let {
    baseUrl = "",
    Request: CustomRequest = globalThis.Request,
    fetch: baseFetch = globalThis.fetch,
    querySerializer: globalQuerySerializer,
    bodySerializer: globalBodySerializer,
    pathSerializer: globalPathSerializer,
    headers: baseHeaders,
    requestInitExt = void 0,
    ...baseOptions
  } = { ...clientOptions };
  requestInitExt = supportsRequestInitExt() ? requestInitExt : void 0;
  baseUrl = removeTrailingSlash(baseUrl);
  const globalMiddlewares = [];
  async function coreFetch(schemaPath, fetchOptions) {
    const {
      baseUrl: localBaseUrl,
      fetch = baseFetch,
      Request: Request2 = CustomRequest,
      headers,
      params = {},
      parseAs = "json",
      querySerializer: requestQuerySerializer,
      bodySerializer = globalBodySerializer ?? defaultBodySerializer,
      pathSerializer: requestPathSerializer,
      body,
      middleware: requestMiddlewares = [],
      ...init
    } = fetchOptions || {};
    let finalBaseUrl = baseUrl;
    if (localBaseUrl) {
      finalBaseUrl = removeTrailingSlash(localBaseUrl) ?? baseUrl;
    }
    let querySerializer = typeof globalQuerySerializer === "function" ? globalQuerySerializer : createQuerySerializer(globalQuerySerializer);
    if (requestQuerySerializer) {
      querySerializer = typeof requestQuerySerializer === "function" ? requestQuerySerializer : createQuerySerializer({
        ...typeof globalQuerySerializer === "object" ? globalQuerySerializer : {},
        ...requestQuerySerializer
      });
    }
    const pathSerializer = requestPathSerializer || globalPathSerializer || defaultPathSerializer;
    const serializedBody = body === void 0 ? void 0 : bodySerializer(
      body,
      // Note: we declare mergeHeaders() both here and below because it’s a bit of a chicken-or-egg situation:
      // bodySerializer() needs all headers so we aren’t dropping ones set by the user, however,
      // the result of this ALSO sets the lowest-priority content-type header. So we re-merge below,
      // setting the content-type at the very beginning to be overwritten.
      // Lastly, based on the way headers work, it’s not a simple “present-or-not” check becauase null intentionally un-sets headers.
      mergeHeaders(baseHeaders, headers, params.header)
    );
    const finalHeaders = mergeHeaders(
      // with no body, we should not to set Content-Type
      serializedBody === void 0 || // if serialized body is FormData; browser will correctly set Content-Type & boundary expression
      serializedBody instanceof FormData ? {} : {
        "Content-Type": "application/json"
      },
      baseHeaders,
      headers,
      params.header
    );
    const finalMiddlewares = [...globalMiddlewares, ...requestMiddlewares];
    const requestInit = {
      redirect: "follow",
      ...baseOptions,
      ...init,
      body: serializedBody,
      headers: finalHeaders
    };
    let id;
    let options;
    let request = new Request2(
      createFinalURL(schemaPath, { baseUrl: finalBaseUrl, params, querySerializer, pathSerializer }),
      requestInit
    );
    let response;
    for (const key in init) {
      if (!(key in request)) {
        request[key] = init[key];
      }
    }
    if (finalMiddlewares.length) {
      id = randomID();
      options = Object.freeze({
        baseUrl: finalBaseUrl,
        fetch,
        parseAs,
        querySerializer,
        bodySerializer,
        pathSerializer
      });
      for (const m of finalMiddlewares) {
        if (m && typeof m === "object" && typeof m.onRequest === "function") {
          const result = await m.onRequest({
            request,
            schemaPath,
            params,
            options,
            id
          });
          if (result) {
            if (result instanceof Request2) {
              request = result;
            } else if (result instanceof Response) {
              response = result;
              break;
            } else {
              throw new Error("onRequest: must return new Request() or Response() when modifying the request");
            }
          }
        }
      }
    }
    if (!response) {
      try {
        response = await fetch(request, requestInitExt);
      } catch (error2) {
        let errorAfterMiddleware = error2;
        if (finalMiddlewares.length) {
          for (let i = finalMiddlewares.length - 1; i >= 0; i--) {
            const m = finalMiddlewares[i];
            if (m && typeof m === "object" && typeof m.onError === "function") {
              const result = await m.onError({
                request,
                error: errorAfterMiddleware,
                schemaPath,
                params,
                options,
                id
              });
              if (result) {
                if (result instanceof Response) {
                  errorAfterMiddleware = void 0;
                  response = result;
                  break;
                }
                if (result instanceof Error) {
                  errorAfterMiddleware = result;
                  continue;
                }
                throw new Error("onError: must return new Response() or instance of Error");
              }
            }
          }
        }
        if (errorAfterMiddleware) {
          throw errorAfterMiddleware;
        }
      }
      if (finalMiddlewares.length) {
        for (let i = finalMiddlewares.length - 1; i >= 0; i--) {
          const m = finalMiddlewares[i];
          if (m && typeof m === "object" && typeof m.onResponse === "function") {
            const result = await m.onResponse({
              request,
              response,
              schemaPath,
              params,
              options,
              id
            });
            if (result) {
              if (!(result instanceof Response)) {
                throw new Error("onResponse: must return new Response() when modifying the response");
              }
              response = result;
            }
          }
        }
      }
    }
    const contentLength = response.headers.get("Content-Length");
    if (response.status === 204 || request.method === "HEAD" || contentLength === "0" && !response.headers.get("Transfer-Encoding")?.includes("chunked")) {
      return response.ok ? { data: void 0, response } : { error: void 0, response };
    }
    if (response.ok) {
      const getResponseData = async () => {
        if (parseAs === "stream") {
          return response.body;
        }
        if (parseAs === "json" && !contentLength) {
          const raw = await response.text();
          return raw ? JSON.parse(raw) : void 0;
        }
        return await response[parseAs]();
      };
      return { data: await getResponseData(), response };
    }
    let error = await response.text();
    try {
      error = JSON.parse(error);
    } catch {
    }
    return { error, response };
  }
  return {
    request(method, url, init) {
      return coreFetch(url, { ...init, method: method.toUpperCase() });
    },
    /** Call a GET endpoint */
    GET(url, init) {
      return coreFetch(url, { ...init, method: "GET" });
    },
    /** Call a PUT endpoint */
    PUT(url, init) {
      return coreFetch(url, { ...init, method: "PUT" });
    },
    /** Call a POST endpoint */
    POST(url, init) {
      return coreFetch(url, { ...init, method: "POST" });
    },
    /** Call a DELETE endpoint */
    DELETE(url, init) {
      return coreFetch(url, { ...init, method: "DELETE" });
    },
    /** Call a OPTIONS endpoint */
    OPTIONS(url, init) {
      return coreFetch(url, { ...init, method: "OPTIONS" });
    },
    /** Call a HEAD endpoint */
    HEAD(url, init) {
      return coreFetch(url, { ...init, method: "HEAD" });
    },
    /** Call a PATCH endpoint */
    PATCH(url, init) {
      return coreFetch(url, { ...init, method: "PATCH" });
    },
    /** Call a TRACE endpoint */
    TRACE(url, init) {
      return coreFetch(url, { ...init, method: "TRACE" });
    },
    /** Register middleware */
    use(...middleware2) {
      for (const m of middleware2) {
        if (!m) {
          continue;
        }
        if (typeof m !== "object" || !("onRequest" in m || "onResponse" in m || "onError" in m)) {
          throw new Error("Middleware must be an object with one of `onRequest()`, `onResponse() or `onError()`");
        }
        globalMiddlewares.push(m);
      }
    },
    /** Unregister middleware */
    eject(...middleware2) {
      for (const m of middleware2) {
        const i = globalMiddlewares.indexOf(m);
        if (i !== -1) {
          globalMiddlewares.splice(i, 1);
        }
      }
    }
  };
}
function serializePrimitiveParam(name, value, options) {
  if (value === void 0 || value === null) {
    return "";
  }
  if (typeof value === "object") {
    throw new Error(
      "Deeply-nested arrays/objects aren\u2019t supported. Provide your own `querySerializer()` to handle these."
    );
  }
  return `${name}=${options?.allowReserved === true ? value : encodeURIComponent(value)}`;
}
function serializeObjectParam(name, value, options) {
  if (!value || typeof value !== "object") {
    return "";
  }
  const values = [];
  const joiner = {
    simple: ",",
    label: ".",
    matrix: ";"
  }[options.style] || "&";
  if (options.style !== "deepObject" && options.explode === false) {
    for (const k in value) {
      values.push(k, options.allowReserved === true ? value[k] : encodeURIComponent(value[k]));
    }
    const final2 = values.join(",");
    switch (options.style) {
      case "form": {
        return `${name}=${final2}`;
      }
      case "label": {
        return `.${final2}`;
      }
      case "matrix": {
        return `;${name}=${final2}`;
      }
      default: {
        return final2;
      }
    }
  }
  for (const k in value) {
    const finalName = options.style === "deepObject" ? `${name}[${k}]` : k;
    values.push(serializePrimitiveParam(finalName, value[k], options));
  }
  const final = values.join(joiner);
  return options.style === "label" || options.style === "matrix" ? `${joiner}${final}` : final;
}
function serializeArrayParam(name, value, options) {
  if (!Array.isArray(value)) {
    return "";
  }
  if (options.explode === false) {
    const joiner2 = { form: ",", spaceDelimited: "%20", pipeDelimited: "|" }[options.style] || ",";
    const final = (options.allowReserved === true ? value : value.map((v) => encodeURIComponent(v))).join(joiner2);
    switch (options.style) {
      case "simple": {
        return final;
      }
      case "label": {
        return `.${final}`;
      }
      case "matrix": {
        return `;${name}=${final}`;
      }
      // case "spaceDelimited":
      // case "pipeDelimited":
      default: {
        return `${name}=${final}`;
      }
    }
  }
  const joiner = { simple: ",", label: ".", matrix: ";" }[options.style] || "&";
  const values = [];
  for (const v of value) {
    if (options.style === "simple" || options.style === "label") {
      values.push(options.allowReserved === true ? v : encodeURIComponent(v));
    } else {
      values.push(serializePrimitiveParam(name, v, options));
    }
  }
  return options.style === "label" || options.style === "matrix" ? `${joiner}${values.join(joiner)}` : values.join(joiner);
}
function createQuerySerializer(options) {
  return function querySerializer(queryParams) {
    const search = [];
    if (queryParams && typeof queryParams === "object") {
      for (const name in queryParams) {
        const value = queryParams[name];
        if (value === void 0 || value === null) {
          continue;
        }
        if (Array.isArray(value)) {
          if (value.length === 0) {
            continue;
          }
          search.push(
            serializeArrayParam(name, value, {
              style: "form",
              explode: true,
              ...options?.array,
              allowReserved: options?.allowReserved || false
            })
          );
          continue;
        }
        if (typeof value === "object") {
          search.push(
            serializeObjectParam(name, value, {
              style: "deepObject",
              explode: true,
              ...options?.object,
              allowReserved: options?.allowReserved || false
            })
          );
          continue;
        }
        search.push(serializePrimitiveParam(name, value, options));
      }
    }
    return search.join("&");
  };
}
function defaultPathSerializer(pathname, pathParams) {
  let nextURL = pathname;
  for (const match of pathname.match(PATH_PARAM_RE) ?? []) {
    let name = match.substring(1, match.length - 1);
    let explode = false;
    let style = "simple";
    if (name.endsWith("*")) {
      explode = true;
      name = name.substring(0, name.length - 1);
    }
    if (name.startsWith(".")) {
      style = "label";
      name = name.substring(1);
    } else if (name.startsWith(";")) {
      style = "matrix";
      name = name.substring(1);
    }
    if (!pathParams || pathParams[name] === void 0 || pathParams[name] === null) {
      continue;
    }
    const value = pathParams[name];
    if (Array.isArray(value)) {
      nextURL = nextURL.replace(match, serializeArrayParam(name, value, { style, explode }));
      continue;
    }
    if (typeof value === "object") {
      nextURL = nextURL.replace(match, serializeObjectParam(name, value, { style, explode }));
      continue;
    }
    if (style === "matrix") {
      nextURL = nextURL.replace(match, `;${serializePrimitiveParam(name, value)}`);
      continue;
    }
    nextURL = nextURL.replace(match, style === "label" ? `.${encodeURIComponent(value)}` : encodeURIComponent(value));
  }
  return nextURL;
}
function defaultBodySerializer(body, headers) {
  if (body instanceof FormData) {
    return body;
  }
  if (headers) {
    const contentType = headers.get instanceof Function ? headers.get("Content-Type") ?? headers.get("content-type") : headers["Content-Type"] ?? headers["content-type"];
    if (contentType === "application/x-www-form-urlencoded") {
      return new URLSearchParams(body).toString();
    }
  }
  return JSON.stringify(body);
}
function createFinalURL(pathname, options) {
  let finalURL = `${options.baseUrl}${pathname}`;
  if (options.params?.path) {
    finalURL = options.pathSerializer(finalURL, options.params.path);
  }
  let search = options.querySerializer(options.params.query ?? {});
  if (search.startsWith("?")) {
    search = search.substring(1);
  }
  if (search) {
    finalURL += `?${search}`;
  }
  return finalURL;
}
function mergeHeaders(...allHeaders) {
  const finalHeaders = new Headers();
  for (const h of allHeaders) {
    if (!h || typeof h !== "object") {
      continue;
    }
    const iterator = h instanceof Headers ? h.entries() : Object.entries(h);
    for (const [k, v] of iterator) {
      if (v === null) {
        finalHeaders.delete(k);
      } else if (Array.isArray(v)) {
        for (const v2 of v) {
          finalHeaders.append(k, v2);
        }
      } else if (v !== void 0) {
        finalHeaders.set(k, v);
      }
    }
  }
  return finalHeaders;
}
function removeTrailingSlash(url) {
  if (url.endsWith("/")) {
    return url.substring(0, url.length - 1);
  }
  return url;
}

// node_modules/@mycroblog/mykit/dist/idempotency.js
var idempotencyKeyHeader = "Idempotency-Key";
var problemTypeIdempotencyKeyInUse = "/api/v1/problems/idempotency-key-in-use";
var writesWithoutIdempotencyKey = [
  { method: "POST", path: "/two_factor/totp/setup" },
  { method: "POST", path: "/two_factor/totp" },
  { method: "POST", path: "/two_factor/recovery_codes" },
  { method: "POST", path: "/passkeys/registration" },
  { method: "POST", path: "/passkeys/confirmation" },
  { method: "POST", path: "/linked_identities" },
  { method: "POST", path: "/linked_identities/confirmation" },
  { method: "POST", path: "/oauth_apps" },
  { method: "POST", path: "/oauth_apps/{id}/rotate_secret" },
  { method: "POST", path: "/oauth_apps/{id}/tokens" },
  { method: "POST", path: "/oauth_apps/{id}/trusts" },
  { method: "POST", path: "/voice/rooms" },
  { method: "POST", path: "/voice/rooms/{id}/participation" },
  { method: "POST", path: "/voice/rooms/{id}/grant" },
  { method: "POST", path: "/admin/webhooks" },
  { method: "POST", path: "/admin/webhooks/{id}/rotate_secret" },
  { method: "POST", path: "/admin/accounts/{id}/password_reset_link" },
  { method: "POST", path: "/admin/accounts/{id}/reveal" },
  { method: "POST", path: "/admin/instances/{domain}/deliveries/{id}/reveal" },
  { method: "POST", path: "/supporter/checkout" },
  { method: "POST", path: "/supporter/tips" },
  { method: "POST", path: "/supporter/portal" }
];
var writesSentWithoutIdempotencyKey = [
  { method: "POST", path: "/voice/rooms/{id}/signals" },
  { method: "POST", path: "/voice/rooms/{id}/heartbeat" },
  { method: "POST", path: "/voice/rooms/{id}/mic" },
  { method: "POST", path: "/client_errors" },
  { method: "POST", path: "/client_measurements" }
];
function addsIdempotencyKey(method, schemaPath) {
  const m = method.toUpperCase();
  return acceptsIdempotencyKey(m, schemaPath) && !writesSentWithoutIdempotencyKey.some((op) => op.method === m && op.path === schemaPath);
}
var idempotencyKeyOperations = [
  { method: "DELETE", path: "/custom_emojis/mine/{id}" },
  { method: "PATCH", path: "/custom_emojis/mine/{id}" },
  { method: "POST", path: "/custom_emoji_requests" },
  { method: "POST", path: "/custom_emoji_requests/{id}/withdraw" },
  { method: "PATCH", path: "/accounts/update_credentials" },
  { method: "POST", path: "/accounts/aliases" },
  { method: "DELETE", path: "/accounts/aliases" },
  { method: "PATCH", path: "/preferences" },
  { method: "PUT", path: "/preferences/auto_delete" },
  { method: "POST", path: "/preferences/auto_delete/preview" },
  { method: "PUT", path: "/preferences/badges/{role_id}" },
  { method: "PATCH", path: "/preferences/notifications" },
  { method: "PATCH", path: "/preferences/notification_policy" },
  { method: "PUT", path: "/preferences/event_reminders" },
  { method: "PUT", path: "/preferences/supporter_listing" },
  { method: "POST", path: "/accounts/deactivation" },
  { method: "POST", path: "/accounts/delete" },
  { method: "POST", path: "/accounts/move" },
  { method: "DELETE", path: "/accounts/move" },
  { method: "POST", path: "/accounts/password" },
  { method: "POST", path: "/accounts/password/remove" },
  { method: "POST", path: "/accounts/email/verification" },
  { method: "POST", path: "/exports" },
  { method: "POST", path: "/imports" },
  { method: "POST", path: "/imports/preview" },
  { method: "POST", path: "/two_factor/totp/disable" },
  { method: "POST", path: "/passkeys" },
  { method: "DELETE", path: "/passkeys/{id}" },
  { method: "DELETE", path: "/linked_identities/{id}" },
  { method: "POST", path: "/sessions/revoke_others" },
  { method: "DELETE", path: "/sessions/{id}" },
  { method: "DELETE", path: "/authorized_apps/{id}" },
  { method: "DELETE", path: "/oauth_apps/{id}" },
  { method: "PATCH", path: "/oauth_apps/{id}" },
  { method: "DELETE", path: "/oauth_apps/{id}/trusts/{trust_id}" },
  { method: "POST", path: "/accounts/{id}/block" },
  { method: "DELETE", path: "/accounts/{id}/block" },
  { method: "POST", path: "/accounts/{id}/follow" },
  { method: "DELETE", path: "/accounts/{id}/follow" },
  { method: "POST", path: "/accounts/{id}/mute" },
  { method: "DELETE", path: "/accounts/{id}/mute" },
  { method: "PUT", path: "/accounts/{id}/note" },
  { method: "DELETE", path: "/accounts/{id}/note" },
  { method: "DELETE", path: "/accounts/{id}/follower" },
  { method: "POST", path: "/accounts/{id}/subscribe" },
  { method: "DELETE", path: "/accounts/{id}/subscribe" },
  { method: "POST", path: "/follow_requests/{id}/accept" },
  { method: "POST", path: "/follow_requests/{id}/reject" },
  { method: "POST", path: "/interaction_requests/{id}/accept" },
  { method: "POST", path: "/interaction_requests/{id}/reject" },
  { method: "POST", path: "/domain_mutes" },
  { method: "DELETE", path: "/domain_mutes/{domain}" },
  { method: "POST", path: "/lists" },
  { method: "DELETE", path: "/lists/{id}" },
  { method: "PATCH", path: "/lists/{id}" },
  { method: "POST", path: "/lists/{id}/accounts/{account_id}" },
  { method: "DELETE", path: "/lists/{id}/accounts/{account_id}" },
  { method: "POST", path: "/media" },
  { method: "PATCH", path: "/media/{id}" },
  { method: "POST", path: "/moderation/actions/{id}/appeal" },
  { method: "POST", path: "/hook_decisions/{id}/appeal" },
  { method: "PUT", path: "/notifications/marker" },
  { method: "POST", path: "/notifications/{id}/dismiss" },
  { method: "POST", path: "/notifications/{id}/read" },
  { method: "POST", path: "/notifications/requests/{id}/accept" },
  { method: "POST", path: "/notifications/requests/{id}/dismiss" },
  { method: "POST", path: "/notifications/dismiss" },
  { method: "POST", path: "/notifications/read" },
  { method: "PUT", path: "/push/subscription" },
  { method: "DELETE", path: "/push/subscription" },
  { method: "POST", path: "/statuses" },
  { method: "POST", path: "/articles" },
  { method: "POST", path: "/articles/preview" },
  { method: "PUT", path: "/articles/{id}" },
  { method: "POST", path: "/drafts" },
  { method: "PUT", path: "/drafts/{id}" },
  { method: "DELETE", path: "/drafts/{id}" },
  { method: "PUT", path: "/drafts/{id}/schedule" },
  { method: "DELETE", path: "/drafts/{id}/schedule" },
  { method: "POST", path: "/drafts/{id}/publish" },
  { method: "PUT", path: "/statuses/{id}" },
  { method: "DELETE", path: "/statuses/{id}" },
  { method: "POST", path: "/statuses/{id}/bookmark" },
  { method: "DELETE", path: "/statuses/{id}/bookmark" },
  { method: "POST", path: "/statuses/{id}/mute" },
  { method: "DELETE", path: "/statuses/{id}/mute" },
  { method: "POST", path: "/statuses/{id}/boost" },
  { method: "DELETE", path: "/statuses/{id}/boost" },
  { method: "POST", path: "/statuses/{id}/favourite" },
  { method: "DELETE", path: "/statuses/{id}/favourite" },
  { method: "POST", path: "/statuses/{id}/pin" },
  { method: "DELETE", path: "/statuses/{id}/pin" },
  { method: "POST", path: "/statuses/{id}/poll/votes" },
  { method: "PUT", path: "/statuses/{id}/reaction" },
  { method: "DELETE", path: "/statuses/{id}/reaction" },
  { method: "POST", path: "/statuses/{id}/translation" },
  { method: "PUT", path: "/statuses/{id}/interaction_policy" },
  { method: "DELETE", path: "/statuses/{id}/quotes/{quote_id}/approval" },
  { method: "POST", path: "/tags/{hashtag}/follow" },
  { method: "DELETE", path: "/tags/{hashtag}/follow" },
  { method: "POST", path: "/filters" },
  { method: "PUT", path: "/filters/{id}" },
  { method: "DELETE", path: "/filters/{id}" },
  { method: "PUT", path: "/featured_tags" },
  { method: "POST", path: "/conversations/{id}/read" },
  { method: "POST", path: "/conversations/{id}/hide" },
  { method: "POST", path: "/reports" },
  { method: "POST", path: "/announcements/{id}/read" },
  { method: "POST", path: "/supporter/subscription/sync" },
  { method: "POST", path: "/supporter/subscription/change" },
  { method: "POST", path: "/supporter/subscription/cancel" },
  { method: "POST", path: "/supporter/subscription/resume" },
  { method: "POST", path: "/supporter/subscription/cancel_scheduled_change" },
  { method: "DELETE", path: "/voice/rooms/{id}" },
  { method: "PATCH", path: "/voice/rooms/{id}" },
  { method: "DELETE", path: "/voice/rooms/{id}/participation" },
  { method: "POST", path: "/voice/rooms/{id}/heartbeat" },
  { method: "POST", path: "/voice/rooms/{id}/host" },
  { method: "POST", path: "/voice/rooms/{id}/speaker" },
  { method: "DELETE", path: "/voice/rooms/{id}/speaker" },
  { method: "POST", path: "/voice/rooms/{id}/hand" },
  { method: "DELETE", path: "/voice/rooms/{id}/hand" },
  { method: "DELETE", path: "/voice/rooms/{id}/participants/{account_id}" },
  { method: "POST", path: "/voice/rooms/{id}/participants/{account_id}/speaking_permission" },
  { method: "DELETE", path: "/voice/rooms/{id}/participants/{account_id}/speaking_permission" },
  { method: "DELETE", path: "/voice/rooms/{id}/participants/{account_id}/hand" },
  { method: "POST", path: "/voice/rooms/{id}/participants/{account_id}/mute" },
  { method: "POST", path: "/voice/rooms/{id}/participants/{account_id}/cohost" },
  { method: "DELETE", path: "/voice/rooms/{id}/participants/{account_id}/cohost" },
  { method: "POST", path: "/voice/rooms/{id}/invitations" },
  { method: "DELETE", path: "/voice/rooms/{id}/invitations/{account_id}" },
  { method: "POST", path: "/voice/rooms/{id}/signals" },
  { method: "POST", path: "/voice/rooms/{id}/mic" },
  { method: "POST", path: "/voice/rooms/{id}/reactions" },
  { method: "POST", path: "/events" },
  { method: "PATCH", path: "/events/{id}" },
  { method: "POST", path: "/events/{id}/cancel" },
  { method: "PUT", path: "/events/{id}/rsvp" },
  { method: "POST", path: "/events/{id}/board" },
  { method: "PUT", path: "/events/{id}/attendees/{account_id}/approval" },
  { method: "DELETE", path: "/events/{id}/attendees/{account_id}/approval" },
  { method: "POST", path: "/events/{id}/invitations" },
  { method: "DELETE", path: "/events/{id}/invitations/{account_id}" },
  { method: "PUT", path: "/events/{id}/coorganizers/{account_id}" },
  { method: "DELETE", path: "/events/{id}/coorganizers/{account_id}" },
  { method: "POST", path: "/events/{id}/candidates" },
  { method: "DELETE", path: "/events/{id}/candidates/{candidate_id}" },
  { method: "PUT", path: "/events/{id}/candidates/{candidate_id}/vote" },
  { method: "POST", path: "/events/{id}/candidates/{candidate_id}/confirm" },
  { method: "POST", path: "/client_errors" },
  { method: "POST", path: "/client_measurements" },
  { method: "DELETE", path: "/admin/jobs" },
  { method: "DELETE", path: "/admin/jobs/{id}" },
  { method: "POST", path: "/admin/jobs/{id}/retry" },
  { method: "POST", path: "/admin/instances/{domain}/mark_available" },
  { method: "POST", path: "/admin/billing_imports/{source}/runs" },
  { method: "POST", path: "/admin/cost_items" },
  { method: "DELETE", path: "/admin/cost_items/{id}" },
  { method: "PATCH", path: "/admin/cost_items/{id}" },
  { method: "POST", path: "/admin/cost_items/{id}/price_revisions" },
  { method: "PUT", path: "/admin/cost_items/{id}/end" },
  { method: "POST", path: "/admin/exchange_rates" },
  { method: "POST", path: "/admin/domain_actions" },
  { method: "POST", path: "/admin/hook_decisions/{id}/override" },
  { method: "POST", path: "/admin/hook_appeals/{id}/uphold" },
  { method: "POST", path: "/admin/hook_appeals/{id}/overturn" },
  { method: "POST", path: "/admin/error_groups/{id}/resolve" },
  { method: "POST", path: "/admin/error_groups/{id}/mute" },
  { method: "POST", path: "/admin/error_groups/{id}/unmute" },
  { method: "POST", path: "/admin/domain_actions/{id}/lift" },
  { method: "POST", path: "/admin/reports/{id}/assign_to_self" },
  { method: "POST", path: "/admin/reports/{id}/unassign" },
  { method: "POST", path: "/admin/reports/{id}/resolve" },
  { method: "POST", path: "/admin/reports/{id}/notes" },
  { method: "POST", path: "/admin/reports/{id}/reopen" },
  { method: "POST", path: "/admin/reports/{id}/forward" },
  { method: "POST", path: "/admin/reports/{id}/comment/translation" },
  { method: "POST", path: "/admin/reports/{id}/statuses/{status_id}/translation" },
  { method: "POST", path: "/admin/voice_rooms/{id}/end" },
  { method: "POST", path: "/admin/events/{id}/cancel" },
  { method: "POST", path: "/admin/accounts/{id}/actions" },
  { method: "POST", path: "/admin/account_actions/{id}/lift" },
  { method: "POST", path: "/admin/rules" },
  { method: "PUT", path: "/admin/rules/{id}" },
  { method: "POST", path: "/admin/rules/{id}/move" },
  { method: "POST", path: "/admin/rules/{id}/retire" },
  { method: "POST", path: "/admin/announcements" },
  { method: "PUT", path: "/admin/announcements/{id}" },
  { method: "DELETE", path: "/admin/announcements/{id}" },
  { method: "POST", path: "/admin/announcements/{id}/publish" },
  { method: "POST", path: "/admin/announcements/{id}/withdraw" },
  { method: "PUT", path: "/admin/theme/draft" },
  { method: "POST", path: "/admin/theme/publish" },
  { method: "POST", path: "/admin/theme/restore" },
  { method: "POST", path: "/admin/instance/brand/sanitize" },
  { method: "PUT", path: "/admin/instance/brand/{kind}" },
  { method: "DELETE", path: "/admin/instance/brand/{kind}" },
  { method: "POST", path: "/admin/custom_emojis" },
  { method: "DELETE", path: "/admin/custom_emojis/{id}" },
  { method: "PATCH", path: "/admin/custom_emojis/{id}" },
  { method: "POST", path: "/admin/custom_emojis/{id}/enable" },
  { method: "POST", path: "/admin/custom_emojis/{id}/disable" },
  { method: "PUT", path: "/admin/custom_emojis/{id}/image" },
  { method: "POST", path: "/admin/custom_emojis/{id}/copy" },
  { method: "POST", path: "/admin/custom_emoji_requests/{id}/approve" },
  { method: "POST", path: "/admin/custom_emoji_requests/{id}/reject" },
  { method: "PUT", path: "/admin/instance_texts/{key}" },
  { method: "POST", path: "/admin/accounts/{id}/two_factor/disable" },
  { method: "POST", path: "/admin/accounts/{id}/email_suppression/lift" },
  { method: "POST", path: "/admin/roles" },
  { method: "DELETE", path: "/admin/roles/{role}" },
  { method: "PATCH", path: "/admin/roles/{role}" },
  { method: "PUT", path: "/admin/accounts/{id}/roles/{role}" },
  { method: "DELETE", path: "/admin/accounts/{id}/roles/{role}" },
  { method: "POST", path: "/admin/appeals/{id}/overturn" },
  { method: "POST", path: "/admin/appeals/{id}/uphold" },
  { method: "POST", path: "/admin/registrations/{id}/approve" },
  { method: "POST", path: "/admin/registrations/{id}/reject" },
  { method: "POST", path: "/admin/signup_blocks" },
  { method: "POST", path: "/admin/signup_blocks/{id}/lift" },
  { method: "POST", path: "/admin/signup_blocks/import" },
  { method: "POST", path: "/admin/domain_actions/import/preview" },
  { method: "POST", path: "/admin/domain_actions/import" },
  { method: "POST", path: "/admin/domain_list_subscriptions" },
  { method: "DELETE", path: "/admin/domain_list_subscriptions/{id}" },
  { method: "PATCH", path: "/admin/domain_list_subscriptions/{id}" },
  { method: "POST", path: "/admin/domain_list_subscriptions/{id}/fetch" },
  { method: "POST", path: "/admin/domain_list_subscriptions/{id}/drafts/accept" },
  { method: "POST", path: "/admin/domain_list_subscriptions/{id}/drafts/reject" },
  { method: "PATCH", path: "/admin/settings" },
  { method: "POST", path: "/admin/domain_allows" },
  { method: "DELETE", path: "/admin/domain_allows/{domain}" },
  { method: "POST", path: "/invites" },
  { method: "POST", path: "/invites/{id}/revoke" },
  { method: "POST", path: "/admin/invites" },
  { method: "POST", path: "/admin/invites/{id}/revoke" },
  { method: "PUT", path: "/admin/closure/announcement" },
  { method: "DELETE", path: "/admin/closure/announcement" },
  { method: "POST", path: "/admin/closure/close" },
  { method: "POST", path: "/admin/oauth_clients/{id}/disable" },
  { method: "POST", path: "/admin/oauth_clients/{id}/enable" },
  { method: "POST", path: "/admin/oauth_client_host_denials" },
  { method: "DELETE", path: "/admin/oauth_client_host_denials/{host}" },
  { method: "POST", path: "/admin/login_providers" },
  { method: "DELETE", path: "/admin/login_providers/{id}" },
  { method: "PATCH", path: "/admin/login_providers/{id}" },
  { method: "POST", path: "/admin/login_providers/{id}/enable" },
  { method: "POST", path: "/admin/login_providers/{id}/disable" },
  { method: "POST", path: "/admin/login_providers/{id}/rotate_secret" },
  { method: "DELETE", path: "/admin/webhooks/{id}" },
  { method: "PATCH", path: "/admin/webhooks/{id}" },
  { method: "POST", path: "/admin/webhooks/{id}/enable" },
  { method: "POST", path: "/admin/webhooks/{id}/disable" },
  { method: "POST", path: "/admin/webhooks/{id}/test" },
  { method: "POST", path: "/admin/webhooks/{id}/deliveries/{delivery_id}/redeliver" },
  { method: "POST", path: "/admin/link_cards/refetch" },
  { method: "PUT", path: "/admin/link_card_domains/{domain}" },
  { method: "DELETE", path: "/admin/link_card_domains/{domain}" },
  { method: "POST", path: "/admin/relays" },
  { method: "DELETE", path: "/admin/relays/{id}" },
  { method: "POST", path: "/admin/relays/{id}/follow" },
  { method: "DELETE", path: "/admin/relays/{id}/follow" },
  { method: "POST", path: "/admin/statuses/{id}/refetch" },
  { method: "POST", path: "/admin/accounts/{id}/refetch_statuses" },
  { method: "POST", path: "/admin/instances/{domain}/refetch_statuses" },
  { method: "POST", path: "/admin/payment_reconciliation/runs" },
  { method: "PUT", path: "/admin/supporter_program" },
  { method: "PUT", path: "/admin/supporter_tips" },
  { method: "POST", path: "/admin/supporter_plans" },
  { method: "PATCH", path: "/admin/supporter_plans/{id}" },
  { method: "POST", path: "/admin/supporter_plans/{id}/retire" },
  { method: "POST", path: "/admin/supporter_subscriptions/{id}/end" }
];
var writes = /* @__PURE__ */ new Set(["POST", "PUT", "PATCH", "DELETE"]);
function isWrite(method) {
  return writes.has(method.toUpperCase());
}
function acceptsIdempotencyKey(method, schemaPath) {
  const m = method.toUpperCase();
  return isWrite(m) && !writesWithoutIdempotencyKey.some((op) => op.method === m && op.path === schemaPath);
}
function acceptsIdempotencyKeyAt(method, path) {
  const m = method.toUpperCase();
  if (!isWrite(m) || !path.startsWith("/"))
    return false;
  const segments = path.split("/");
  return !writesWithoutIdempotencyKey.some((op) => {
    const pattern = op.path.split("/");
    return op.method === m && pattern.length === segments.length && pattern.every((p, i) => p.startsWith("{") && p.endsWith("}") ? segments[i] !== "" : p === segments[i]);
  });
}

// node_modules/@mycroblog/mykit/dist/problem.js
var problemTypeAboutBlank = "about:blank";
var ProblemError = class extends Error {
  name = "ProblemError";
  /** The whole problem document, extension members included. */
  problem;
  /** The headers of the answer, such as Retry-After and WWW-Authenticate. */
  headers;
  constructor(problem, headers) {
    super(problemMessage(problem));
    this.problem = problem;
    this.headers = headers;
  }
  /** The URI that identifies the problem type, `about:blank` when the problem means no more than its status. */
  get type() {
    return this.problem.type;
  }
  /** The HTTP status of the answer. */
  get status() {
    return this.problem.status;
  }
  /** The localized summary of the problem type. */
  get title() {
    return this.problem.title;
  }
  /** The localized explanation of this occurrence. */
  get detail() {
    return this.problem.detail;
  }
};
function problemMessage(p) {
  let s = `mykit: ${String(p.status)} ${p.type}`;
  if (p.title !== "")
    s += `: ${p.title}`;
  if (p.detail !== void 0 && p.detail !== "")
    s += `: ${p.detail}`;
  return s;
}
async function problemFromResponse(response) {
  let doc = {};
  if (isJSON(response.headers.get("Content-Type"))) {
    try {
      const parsed = JSON.parse(await response.text());
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed))
        doc = parsed;
    } catch {
    }
  } else {
    await response.body?.cancel();
  }
  const problem = {
    ...doc,
    type: typeof doc["type"] === "string" && doc["type"] !== "" ? doc["type"] : problemTypeAboutBlank,
    title: typeof doc["title"] === "string" && doc["title"] !== "" ? doc["title"] : response.statusText,
    // The status of the answer is the one that happened, whatever the document says.
    status: response.status
  };
  if (typeof doc["detail"] !== "string")
    delete problem.detail;
  return new ProblemError(problem, response.headers);
}
function isJSON(contentType) {
  const mt = contentType?.split(";")[0]?.trim().toLowerCase() ?? "";
  return mt === "application/json" || mt.endsWith("+json");
}
var NetworkError = class extends Error {
  name = "NetworkError";
  method;
  url;
  /**
   * The Idempotency-Key of a request to an operation that takes one, such as posting a status; undefined for any
   * other request. The server may have applied the request without the answer arriving: send it again with this key
   * (its `Idempotency-Key` header parameter) to have it applied once.
   */
  idempotencyKey;
  constructor(method, url, cause, idempotencyKey) {
    super(`mykit: ${method} ${url}: ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
    this.method = method;
    this.url = url;
    this.idempotencyKey = idempotencyKey;
  }
};

// node_modules/@mycroblog/mykit/dist/oauth.js
var tokenPath = "/oauth/token";
function base64url(bytes) {
  let s = "";
  for (const b of bytes)
    s += String.fromCharCode(b);
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
function newCodeVerifier() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}
async function codeChallenge(verifier) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(digest));
}
function exchange(oauth, code, verifier) {
  return tokenRequest(oauth, {
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    redirect_uri: oauth.redirectUri ?? ""
  });
}
var OAuthError = class extends Error {
  name = "OAuthError";
  /** The HTTP status of the answer. */
  status;
  /** The error code, such as "invalid_grant". */
  code;
  description;
  constructor(status, code, description = "") {
    super(`mykit: oauth: ${code}${description === "" ? "" : `: ${description}`}`);
    this.status = status;
    this.code = code;
    this.description = description;
  }
};
function formEncode(s) {
  return new URLSearchParams({ s }).toString().slice("s=".length);
}
async function tokenRequest(oauth, params) {
  const endpoint = new URL(tokenPath, oauth.server).href;
  const form = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v !== "")
      form.set(k, v);
  const headers = new Headers({ "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" });
  if (oauth.clientSecret === void 0 || oauth.clientSecret === "") {
    form.set("client_id", oauth.clientId);
  } else {
    const credentials = `${formEncode(oauth.clientId)}:${formEncode(oauth.clientSecret)}`;
    headers.set("Authorization", `Basic ${btoa(String.fromCharCode(...new TextEncoder().encode(credentials)))}`);
  }
  const fetch = oauth.fetch ?? ((request) => globalThis.fetch(request));
  const now = Date.now();
  let response;
  let body;
  try {
    response = await fetch(new Request(endpoint, { method: "POST", headers, body: form, redirect: "manual" }));
    body = await response.text();
  } catch (error) {
    if (isAbort(error))
      throw error;
    throw new NetworkError("POST", endpoint, error);
  }
  if (response.status !== 200) {
    let code = "";
    let description = "";
    if (response.headers.get("Content-Type")?.split(";")[0]?.trim() === "application/json") {
      try {
        const v = JSON.parse(body);
        if (typeof v.error === "string")
          code = v.error;
        if (typeof v.error_description === "string")
          description = v.error_description;
      } catch {
      }
    }
    throw new OAuthError(response.status, code === "" ? response.statusText || String(response.status) : code, description);
  }
  let tr;
  try {
    tr = JSON.parse(body);
  } catch (error) {
    throw new OAuthError(response.status, "invalid_response", error instanceof Error ? error.message : String(error));
  }
  if (typeof tr.access_token !== "string" || tr.access_token === "" || typeof tr.token_type !== "string" || tr.token_type.toLowerCase() !== "bearer") {
    throw new OAuthError(response.status, "invalid_response", "no bearer access token");
  }
  const token = { accessToken: tr.access_token };
  if (typeof tr.refresh_token === "string" && tr.refresh_token !== "")
    token.refreshToken = tr.refresh_token;
  if (typeof tr.scope === "string")
    token.scope = tr.scope;
  if (typeof tr.expires_in === "number" && tr.expires_in > 0)
    token.expiresAt = now + tr.expires_in * 1e3;
  return token;
}
function isAbort(error) {
  return error instanceof DOMException && (error.name === "AbortError" || error.name === "TimeoutError");
}

// node_modules/@mycroblog/mykit/dist/transport.js
var defaultMaxRetries = 3;
var defaultMaxWait = 6e4;
function createTransport({ fetch, basePath, tokenSource, retry, sleep = sleepSignal }) {
  const maxRetries = retry?.disabled === true ? 0 : retry?.maxRetries ?? defaultMaxRetries;
  const maxWait = retry?.maxWait ?? defaultMaxWait;
  return async (request) => {
    const method = request.method.toUpperCase();
    const path = new URL(request.url).pathname;
    const keyed = path.startsWith(basePath) && acceptsIdempotencyKeyAt(method, path.slice(basePath.length));
    const idempotencyKey = keyed ? request.headers.get(idempotencyKeyHeader) : null;
    const retryable = method === "GET" || method === "HEAD" || idempotencyKey !== null;
    const copy = request.clone();
    let refreshed = false;
    let renewed = null;
    let retries = 0;
    for (let attempt = 0; ; attempt++) {
      const r = attempt === 0 ? request : copy.clone();
      let token = null;
      if (tokenSource !== void 0) {
        token = renewed ?? await tokenSource.getAccessToken();
        renewed = null;
        if (token !== null)
          r.headers.set("Authorization", `Bearer ${token}`);
      }
      let response;
      try {
        response = await fetch(r);
      } catch (error) {
        if (isAbort(error) || request.signal.aborted)
          throw error;
        if (idempotencyKey !== null && retries < maxRetries) {
          const wait = retryDelay(null, retries, maxWait, Date.now()) ?? maxWait;
          retries++;
          await sleep(wait, request.signal);
          continue;
        }
        throw new NetworkError(method, request.url, error, idempotencyKey ?? void 0);
      }
      if (response.status === 401 && token !== null && !refreshed && tokenSource?.refresh !== void 0) {
        refreshed = true;
        renewed = await tokenSource.refresh(token);
        if (renewed === null)
          return response;
        await discard(response);
        continue;
      }
      const busy = (response.status === 429 || response.status === 503) && retryable ? true : (
        // The first request with the key is still being carried out: its answer comes after it ends.
        response.status === 409 && idempotencyKey !== null && await isKeyInUse(response)
      );
      if (busy && retries < maxRetries) {
        const wait = retryDelay(response.headers.get("Retry-After"), retries, maxWait, Date.now());
        if (wait === null)
          return response;
        await discard(response);
        retries++;
        await sleep(wait, request.signal);
        continue;
      }
      return response;
    }
  };
}
async function isKeyInUse(response) {
  if (!/json/i.test(response.headers.get("Content-Type") ?? ""))
    return false;
  try {
    const problem = await response.clone().json();
    return typeof problem === "object" && problem !== null && problem.type === problemTypeIdempotencyKeyInUse;
  } catch {
    return false;
  }
}
async function discard(response) {
  try {
    await response.body?.cancel();
  } catch {
  }
}
function retryDelay(retryAfter, n, limit, now) {
  if (retryAfter !== null && retryAfter !== "") {
    const ms = parseRetryAfter(retryAfter, now) ?? 1e3;
    return ms <= limit ? ms : null;
  }
  const base = 1e3 * 2 ** Math.min(n, 10);
  return Math.min(base + Math.random() * (base / 2), limit);
}
function parseRetryAfter(retryAfter, now) {
  const value = retryAfter?.trim() ?? "";
  if (/^\d+$/.test(value))
    return Number(value) * 1e3;
  if (value === "")
    return null;
  const at = Date.parse(value);
  return Number.isNaN(at) ? null : Math.max(at - now, 0);
}
var maxTimeout = 2 ** 31 - 1;
function sleepSignal(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, Math.min(ms, maxTimeout));
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

// node_modules/@mycroblog/mykit/dist/client.js
var apiBasePath = "/api/v1";
function createClient2(options) {
  const origin = parseOrigin(options.server);
  const client = createClient({
    baseUrl: origin + apiBasePath,
    fetch: createTransport({
      fetch: options.fetch ?? ((request) => globalThis.fetch(request)),
      basePath: apiBasePath,
      tokenSource: options.tokenSource,
      retry: options.retry,
      ...options.sleep === void 0 ? {} : { sleep: options.sleep }
    })
  });
  client.use(middleware(options.acceptLanguage));
  return client;
}
function middleware(acceptLanguage) {
  return {
    onRequest({ request, schemaPath }) {
      const language = typeof acceptLanguage === "function" ? acceptLanguage() : acceptLanguage;
      if (!request.headers.has("Accept-Language") && language !== void 0 && language !== null && language !== "") {
        request.headers.set("Accept-Language", language);
      }
      if (!request.headers.has(idempotencyKeyHeader) && addsIdempotencyKey(request.method, schemaPath)) {
        request.headers.set(idempotencyKeyHeader, crypto.randomUUID());
      }
      return request;
    },
    async onResponse({ response }) {
      if (response.status >= 400)
        throw await problemFromResponse(response);
      return void 0;
    }
  };
}
function parseOrigin(server) {
  if (server === "")
    throw new Error("mykit: server is empty");
  let u;
  try {
    u = new URL(server);
  } catch {
    throw new Error(`mykit: server ${JSON.stringify(server)} is not a URL`);
  }
  if (u.protocol !== "http:" && u.protocol !== "https:" || u.pathname !== "/" && u.pathname !== "" || u.search !== "" || u.hash !== "") {
    throw new Error(`mykit: server ${JSON.stringify(server)} is not an origin such as https://example.com`);
  }
  return u.origin;
}

// node_modules/@mycroblog/mykit/dist/paging.js
async function* all(fetch) {
  let cursor;
  for (; ; ) {
    const page = await fetch(cursor);
    yield* page.items;
    if (page.next_cursor === void 0 || page.next_cursor === null || page.next_cursor === "")
      return;
    cursor = page.next_cursor;
  }
}

// node_modules/@mycroblog/mykit/dist/sse.js
var lineEnd = /\r\n|\n|\r/;
var maxEventLength = 4 << 20;
var EventTooLargeError = class extends Error {
  name = "EventTooLargeError";
  constructor() {
    super(`mykit: a stream event is longer than ${String(maxEventLength)} characters`);
  }
};
var EventStreamParser = class {
  #buffer = "";
  #started = false;
  #event = "";
  #data = "";
  /** Parses the next piece of text and returns the events it completed. It throws an EventTooLargeError at a line or event longer than maxEventLength. */
  push(text) {
    let input2 = this.#buffer + text;
    if (!this.#started && input2.length > 0) {
      this.#started = true;
      if (input2.startsWith("\uFEFF"))
        input2 = input2.slice(1);
    }
    const events = [];
    for (; ; ) {
      const match = lineEnd.exec(input2);
      if (match === null)
        break;
      if (match[0] === "\r" && match.index === input2.length - 1)
        break;
      const event = this.#line(input2.slice(0, match.index));
      if (event !== null)
        events.push(event);
      input2 = input2.slice(match.index + match[0].length);
    }
    if (input2.length > maxEventLength)
      throw new EventTooLargeError();
    this.#buffer = input2;
    return events;
  }
  /** Ends the stream. An event that no blank line completed is discarded, as the standard says. */
  end() {
    const events = this.#buffer.endsWith("\r") ? this.push("\n") : [];
    this.#buffer = "";
    this.#event = "";
    this.#data = "";
    return events;
  }
  /** Processes one line; a blank line dispatches the event collected so far. */
  #line(line) {
    if (line === "")
      return this.#dispatch();
    if (line.startsWith(":"))
      return null;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" "))
      value = value.slice(1);
    if (field === "event")
      this.#event = value;
    else if (field === "data") {
      if (this.#data.length + value.length + 1 > maxEventLength)
        throw new EventTooLargeError();
      this.#data += `${value}
`;
    }
    return null;
  }
  #dispatch() {
    const data = this.#data;
    const event = this.#event === "" ? "message" : this.#event;
    this.#event = "";
    this.#data = "";
    if (data === "")
      return null;
    return { event, data: data.slice(0, -1) };
  }
};

// node_modules/@mycroblog/mykit/dist/stream.js
var defaultHeartbeatTimeout = 6e4;
var HeartbeatTimeoutError = class extends Error {
  name = "HeartbeatTimeoutError";
  constructor(timeout) {
    super(`mykit: no heartbeat from the stream for ${String(timeout)} ms`);
  }
};
var NotEventStreamError = class extends Error {
  name = "NotEventStreamError";
};
var baseDelay = 1e3;
var maxDelay = 6e4;
function streamDelay(failures) {
  const delay = Math.min(maxDelay, baseDelay * 2 ** Math.min(failures, 10));
  return delay / 2 + Math.random() * (delay / 2);
}
async function runStream(options) {
  const path = options.timeline === void 0 ? "/streaming" : `/streaming/timelines/${options.timeline}`;
  const url = `${parseOrigin(options.server)}${apiBasePath}${path}`;
  const fetch = options.fetch ?? ((request) => globalThis.fetch(request));
  const sleep = options.sleep ?? sleepSignal;
  const heartbeat = options.heartbeatTimeout ?? defaultHeartbeatTimeout;
  const { signal } = options;
  let opened = false;
  let failures = 0;
  const aborted = () => signal.aborted;
  while (!aborted()) {
    let wait = null;
    try {
      await connect(url, fetch, heartbeat, options, opened, () => {
        opened = true;
        failures = 0;
      });
    } catch (error) {
      if (aborted())
        return;
      if (!recoverable(error))
        throw error;
      options.onError?.(error);
      failures++;
      if (error instanceof ProblemError && (error.status === 429 || error.status === 503)) {
        wait = parseRetryAfter(error.headers.get("Retry-After"), Date.now());
      }
    }
    if (aborted())
      return;
    try {
      await sleep(wait ?? streamDelay(failures), signal);
    } catch (error) {
      if (aborted())
        return;
      throw error;
    }
  }
}
function recoverable(error) {
  if (error instanceof ProblemError)
    return error.status >= 500 || error.status === 408 || error.status === 429;
  if (error instanceof OAuthError)
    return error.status >= 500 || error.status === 429;
  return error instanceof NetworkError || error instanceof HeartbeatTimeoutError || error instanceof NotEventStreamError;
}
async function connect(url, fetch, heartbeat, options, reconnected, onOpened) {
  const silence = new AbortController();
  let reader = null;
  let timer;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      silence.abort(new HeartbeatTimeoutError(heartbeat));
    }, heartbeat);
  };
  const disarm = () => {
    clearTimeout(timer);
  };
  const signal = AbortSignal.any([options.signal, silence.signal]);
  const stop = () => void reader?.cancel().catch(() => void 0);
  signal.addEventListener("abort", stop, { once: true });
  const silent = (error) => silence.signal.aborted ? silence.signal.reason : error;
  arm();
  try {
    let response;
    try {
      response = await open(url, fetch, options, signal);
    } catch (error) {
      throw silent(error);
    }
    const body = response.body;
    disarm();
    options.onOpen?.(reconnected);
    onOpened();
    arm();
    if (body === null)
      return;
    reader = body.getReader();
    const decoder = new TextDecoder("utf-8");
    const parser = new EventStreamParser();
    try {
      for (; ; ) {
        const { done, value } = await reader.read();
        if (options.signal.aborted)
          return;
        if (silence.signal.aborted)
          throw silence.signal.reason;
        if (done)
          break;
        disarm();
        dispatch(parser.push(decoder.decode(value, { stream: true })), options);
        arm();
      }
      dispatch([...parser.push(decoder.decode()), ...parser.end()], options);
    } catch (error) {
      if (options.signal.aborted)
        throw error;
      throw silent(isAbort(error) ? error : new NetworkError("GET", url, error));
    } finally {
      await reader.cancel().catch(() => void 0);
    }
  } finally {
    disarm();
    signal.removeEventListener("abort", stop);
  }
}
async function open(url, fetch, options, signal) {
  const { tokenSource } = options;
  let renewed = null;
  for (let refreshed = false; ; refreshed = true) {
    const headers = new Headers({ Accept: "text/event-stream", "Cache-Control": "no-cache" });
    const language = typeof options.acceptLanguage === "function" ? options.acceptLanguage() : options.acceptLanguage;
    if (language !== void 0 && language !== null && language !== "")
      headers.set("Accept-Language", language);
    const token = renewed ?? await tokenSource?.getAccessToken() ?? null;
    if (token !== null)
      headers.set("Authorization", `Bearer ${token}`);
    let response;
    try {
      response = await fetch(new Request(url, { headers, signal }));
    } catch (error) {
      if (isAbort(error) || signal.aborted)
        throw signal.aborted ? signal.reason : error;
      throw new NetworkError("GET", url, error);
    }
    if (response.status === 401 && token !== null && !refreshed && tokenSource?.refresh !== void 0) {
      renewed = await tokenSource.refresh(token);
      if (renewed !== null) {
        await response.body?.cancel().catch(() => void 0);
        continue;
      }
    }
    if (response.status >= 400)
      throw await problemFromResponse(response);
    if (!isEventStream(response)) {
      await response.body?.cancel().catch(() => void 0);
      throw new NotEventStreamError(`mykit: GET ${url} answered ${response.headers.get("Content-Type") ?? "no content type"}, not an event stream`);
    }
    return response;
  }
}
function isEventStream(response) {
  return response.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase() === "text/event-stream";
}
function dispatch(events, options) {
  for (const e of events) {
    let parsed;
    try {
      parsed = parseStreamEvent(e);
    } catch (error) {
      options.onError?.(error);
      continue;
    }
    options.onEvent(parsed);
  }
}
var knownEvents = /* @__PURE__ */ new Set([
  "update",
  "status_update",
  "list_update",
  "notification",
  "conversation",
  "announcement",
  "announcement_removed",
  "delete",
  "notification_requests",
  "notifications_read",
  "relationship",
  "domain_mute"
]);
function parseStreamEvent({ event, data }) {
  if (!knownEvents.has(event))
    return { type: "unknown", event, data };
  let value;
  try {
    value = JSON.parse(data);
  } catch (error) {
    throw new Error(`mykit: the data of a stream event "${event}" is no JSON`, { cause: error });
  }
  if (event === "list_update") {
    const { list_id: listId, status } = value ?? {};
    if (typeof listId !== "string" || typeof status !== "object" || status === null || typeof status["id"] !== "string") {
      throw new Error(`mykit: the data of a stream event "${event}" has no list_id or status`);
    }
    return { type: "list_update", listId, status };
  }
  if (event === "notification_requests") {
    const summary = value ?? {};
    if (typeof summary["accounts_count"] !== "number" || typeof summary["notifications_count"] !== "number") {
      throw new Error(`mykit: the data of a stream event "${event}" has no counts`);
    }
    return { type: "notification_requests", summary };
  }
  if (event === "notifications_read") {
    const read = value ?? {};
    if (typeof read["unread_count"] !== "number") {
      throw new Error(`mykit: the data of a stream event "${event}" has no unread_count`);
    }
    return { type: "notifications_read", read };
  }
  if (event === "domain_mute") {
    const { domain, muting } = value ?? {};
    if (typeof domain !== "string" || typeof muting !== "boolean") {
      throw new Error(`mykit: the data of a stream event "${event}" has no domain or muting`);
    }
    return { type: "domain_mute", domain, muting };
  }
  if (typeof value !== "object" || value === null || typeof value["id"] !== "string") {
    throw new Error(`mykit: the data of a stream event "${event}" has no id`);
  }
  switch (event) {
    case "update":
      return { type: "update", status: value };
    case "status_update":
      return { type: "status_update", status: value };
    case "notification":
      return { type: "notification", notification: value };
    case "conversation":
      return { type: "conversation", conversation: value };
    case "announcement":
      return { type: "announcement", announcement: value };
    case "relationship":
      return { type: "relationship", relationship: value };
    case "delete":
      return { type: "delete", id: value.id };
    default:
      return { type: "announcement_removed", id: value.id };
  }
}

// node_modules/@mycroblog/mykit/dist/token.js
var expirySkewMs = 3e4;
function valid(token, now) {
  return token !== null && token.accessToken !== "" && (token.expiresAt === void 0 || now + expirySkewMs < token.expiresAt);
}
function staticToken(accessToken) {
  return {
    getAccessToken: () => Promise.resolve(accessToken)
  };
}
var RefreshingTokenSource = class {
  #oauth;
  #onTokens;
  #now;
  #token;
  /** The renewal in flight, which the requests that need a token meanwhile wait for. */
  #renewal = null;
  /** Whether `onTokens` has not saved #token, the tokens of the last renewal. */
  #unsaved = false;
  /** The save in flight, which the requests that need a token meanwhile wait for. */
  #saving = null;
  /**
   * Starts from `token` (from `exchange`, or saved before) and renews it through the token endpoint of `oauth`.
   * `now` is for tests.
   */
  constructor(oauth, token, onTokens, now = Date.now) {
    this.#oauth = oauth;
    this.#token = token;
    this.#onTokens = onTokens;
    this.#now = now;
  }
  /** The current tokens, or null before the first. */
  get token() {
    return this.#token;
  }
  /** The current access token, renewed first when it has expired. */
  async getAccessToken() {
    if (this.#renewal !== null)
      return (await this.#renewal).accessToken;
    await this.#save();
    if (valid(this.#token, this.#now()))
      return this.#token.accessToken;
    return (await this.#renew()).accessToken;
  }
  /**
   * Renews the token after the server refused `refused`. When another request renewed it since `refused` was handed
   * out, it returns that token instead of renewing again.
   */
  async refresh(refused) {
    if (this.#renewal !== null)
      return (await this.#renewal).accessToken;
    await this.#save();
    if (valid(this.#token, this.#now()) && this.#token.accessToken !== refused)
      return this.#token.accessToken;
    return (await this.#renew()).accessToken;
  }
  /** Runs the refresh_token grant, once for every caller that asks while it runs. */
  #renew() {
    this.#renewal ??= this.#grant().finally(() => {
      this.#renewal = null;
    });
    return this.#renewal;
  }
  async #grant() {
    const current = this.#token;
    if (current?.refreshToken === void 0 || current.refreshToken === "") {
      throw new Error("mykit: the token has expired and there is no refresh token");
    }
    const token = await tokenRequest(this.#oauth, { grant_type: "refresh_token", refresh_token: current.refreshToken });
    token.refreshToken ??= current.refreshToken;
    this.#token = token;
    this.#unsaved = true;
    await this.#save();
    return token;
  }
  /** Passes the tokens of the last renewal to `onTokens` when it has not saved them yet, once for every caller. */
  #save() {
    if (!this.#unsaved)
      return Promise.resolve();
    this.#saving ??= this.#persist().finally(() => {
      this.#saving = null;
    });
    return this.#saving;
  }
  async #persist() {
    if (this.#token !== null)
      await this.#onTokens?.(this.#token);
    this.#unsaved = false;
  }
};

// node_modules/@mycroblog/mykit/dist/upload.js
function nameOf(blob, name, fallback) {
  if (name !== void 0)
    return name;
  return typeof File !== "undefined" && blob instanceof File && blob.name !== "" ? blob.name : fallback;
}
async function uploadMedia(api, input2, init) {
  const form = new FormData();
  form.append("file", input2.file, nameOf(input2.file, input2.fileName, "file"));
  if (input2.thumbnail !== void 0)
    form.append("thumbnail", input2.thumbnail, nameOf(input2.thumbnail, input2.thumbnailName, "thumbnail"));
  if (input2.description !== void 0 && input2.description !== "")
    form.append("description", input2.description);
  if (input2.purpose !== void 0)
    form.append("purpose", input2.purpose);
  const { data } = await api.POST("/media", {
    // The body sent is the FormData of bodySerializer; the typed body only satisfies the spec's shape.
    body: { file: "", purpose: input2.purpose ?? "attachment" },
    bodySerializer: () => form,
    ...init?.signal === void 0 ? {} : { signal: init.signal }
  });
  if (data === void 0)
    throw new Error("mykit: uploadMedia: the answer has no body");
  return data;
}

// src/main.mjs
import { randomUUID } from "node:crypto";
import { appendFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
var escaped = (text) => text.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
var command = (name, text) => process.stdout.write(`::${name}::${escaped(text)}
`);
var ActionError = class extends Error {
};
function input(name) {
  const value = (process.env[`INPUT_${name.toUpperCase()}`] ?? "").trim();
  if (value === "") throw new ActionError(`Set "${name}".`);
  return value;
}
function originOf(server) {
  if (!URL.canParse(server)) throw new ActionError(`"server" is not a URL: ${server}. Write it as https://my.example.`);
  const url = new URL(server);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:"))
    throw new ActionError(`"server" must start with https://: ${server}`);
  return url.origin;
}
function wordsOf(error) {
  if (error instanceof ActionError) return error.message;
  if (error instanceof ProblemError)
    return [`The server refused a request (${error.status}, ${error.type}): ${error.title}`, error.detail].filter((part) => part).join("\n");
  if (error instanceof NetworkError) return `The server did not answer: ${error.cause?.cause?.message ?? error.message}`;
  return String(error?.stack ?? error);
}
try {
  const token = input("access-token");
  command("add-mask", token);
  const my = createClient2({ server: originOf(input("server")), tokenSource: staticToken(token) });
  const AsyncFunction = (async () => {
  }).constructor;
  const script = new AsyncFunction("my", "mykit", "require", input("script"));
  const result = await script(my, dist_exports, createRequire(join(process.cwd(), "script.js")));
  if (result !== void 0) {
    const end = `end_${randomUUID()}`;
    appendFileSync(process.env.GITHUB_OUTPUT, `result<<${end}
${JSON.stringify(result)}
${end}
`);
  }
} catch (error) {
  command("error", wordsOf(error));
  process.exitCode = 1;
}
