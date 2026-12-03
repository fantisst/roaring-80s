mixin () {
  public query func getApiDoc() : async Text {
    "# Roaring 80s backend API\n" #
    "\n" #
    "A small vintage-printer app that prints rough, retro 1980s film-studio opening-title posters (chrome letters, laser sweeps, starfield, grid horizon). The backend writes AI poster copy plus an English image scene description for any visitor (`generatePosterCopy`) and manages user roles and approvals. The poster image itself is generated in the visitor's browser by a public text-to-image service from the returned `scene` plus a fixed retro style prompt, and the app overlays the title on it. The backend stores no posters, images, history or gallery, and it never hands out AI keys.\n" #
    "\n" #
    "## Authentication and identity\n" #
    "\n" #
    "- Sign-in is Internet Identity. The frontend pins an Internet Identity derivation origin, published at `/.well-known/ii-derivation-origin` when available. An agent that holds the user's Internet Identity authorization must derive its principal against that origin (for example `icp identity link web <name> --app <host>`), or it gets a different principal from the one the app knows.\n" #
    "- Such a delegation acts with the user's full authority in this app until it expires.\n" #
    "- `generatePosterCopy` needs no sign-in, registration or approval: anonymous and signed-in callers may both call it.\n" #
    "- Anonymous callers are guests for everything else. Anonymous callers cannot request approval and cannot be approved.\n" #
    "- Registration prerequisite (approval endpoints only): a principal is registered with the access-control system only when it signs in through the app's own frontend, so a principal that never did so is unregistered even if it belongs to the app's owner, and a principal derived against a different origin is a different, unregistered principal. A direct API caller must be signed in (non-anonymous) and registered the same way. An unregistered principal gets `isCallerApproved` = false rather than an error. The first signed-in user to register becomes admin; later users become regular users with `pending` approval.\n" #
    "\n" #
    "## Authorization model\n" #
    "\n" #
    "- Roles: admin, user, guest.\n" #
    "- Approval status per principal: `pending`, `approved`, `rejected`. Admins count as approved.\n" #
    "- Approval gates no AI feature: poster copy is open to everyone. Approvals and roles are kept for the admin Approvals page.\n" #
    "\n" #
    "## Methods\n" #
    "\n" #
    "### isCallerApproved() : bool (query)\n" #
    "Returns true when the caller is approved or admin. Returns false for anonymous or unregistered callers. Does not trap.\n" #
    "\n" #
    "### requestApproval() : () (update)\n" #
    "Signed-in caller asks to be approved; status becomes `pending`. Traps for the anonymous principal. Calling it again is safe (idempotent). A rejected user cannot re-request until an admin calls `removeApproval`.\n" #
    "\n" #
    "### listApprovals() : vec UserApprovalInfo (query, admin only)\n" #
    "Returns `{ principal; status }` for every user who requested approval. Traps for non-admins.\n" #
    "\n" #
    "### setApproval(user : principal, status : ApprovalStatus) : () (update, admin only)\n" #
    "Sets `approved`, `rejected` or `pending` for a user. Traps for non-admins and for the anonymous principal. Idempotent: repeating the same call has the same result.\n" #
    "\n" #
    "### removeApproval(user : principal) : () (update, admin only)\n" #
    "Deletes the user's approval entry so they can request approval again. Traps for non-admins. Safe to repeat.\n" #
    "\n" #
    "### generatePosterCopy(input : text, variantSeed : nat) : variant { ok : text; err : text } (update)\n" #
    "Writes copy for one 1980s film-studio opening-title poster about `input` (a tag, a sentence or a description) using Caffeine Inference on the backend. Open to anonymous and signed-in callers; no sign-in is required.\n" #
    "- `ok` carries the model's raw reply (whitespace-trimmed): one JSON object `{\"headline\": text, \"subtitle\": text, \"tagline\": text, \"palette\": [\"#rrggbb\", ...], \"motif\": text, \"scene\": text}`.\n" #
    "- `headline` (short punchy movie title), `subtitle` and `tagline` are written in the language of `input` (Chinese input gives Chinese titles).\n" #
    "- `scene` is always English, about 300 characters at most: a description of the subject and composition for a text-to-image model, with no words or lettering to draw. The browser appends a fixed rough retro 80s style prompt to it and requests the image itself; the backend never calls an image service.\n" #
    "- `palette` and `motif` are kept for compatibility: `motif` is meant to be one of sun, palm, stars, grid, geometric, arcade, and palette holds 3 to 5 hex colours.\n" #
    "- The reply is model output: extract the text between the first `{` and the last `}`, parse it, and validate every field (lengths, hex format, motif, scene present) before use; fall back gracefully if `scene` is missing.\n" #
    "- `variantSeed` picks one of six creative takes (seed modulo 6) and is echoed in the prompt; use a different seed (New variant) to get a clearly different take. The same seed does not give the same reply.\n" #
    "- Input is trimmed of surrounding whitespace; empty input and input over 500 characters return `err` without calling the model.\n" #
    "- Shared limit: at most 60 accepted generations per rolling hour across all callers together. A signed-in caller must also wait 5 seconds between calls; anonymous callers share one principal and are not subject to that cooldown. Limit hits return `err` whose text contains the word `limit`: `Hourly print limit reached: the poster press is busy. Please try again in a few minutes.` or `Print speed limit: wait a few seconds before printing another poster.` The counters reset on each canister deploy.\n" #
    "- Input errors: `Type a tag or a sentence first.` and `That text is too long for the poster press. Please keep it under 500 characters.`\n" #
    "- Model failures never trap: an empty or missing reply returns `err(\"The printer jammed: no poster copy came back. Please try again.\")` and an unreachable model returns `err(\"Could not reach the poster press. Please try again.\")`; show it and offer a retry. Only missing inference credentials (a platform provisioning problem) make the call trap.\n" #
    "- Not idempotent: every accepted call runs a new model call, costs the app inference credit and uses one slot of the shared hourly limit, even when it fails. Retry only on user action, never in a tight loop. It takes seconds, so show a pending state.\n" #
    "\n" #
    "### Removed: getInferenceCredentials\n" #
    "The browser no longer calls the model directly. `getInferenceCredentials` and its key minting were removed; no method returns an AI key.\n" #
    "\n" #
    "### Access-control endpoints\n" #
    "The standard authorization mixin adds role endpoints such as `getCallerUserRole`, `assignCallerUserRole` (admin only) and `_initialize_access_control` style registration. They follow the role rules above.\n" #
    "\n" #
    "### schema() and execute(json) (query)\n" #
    "OQL data-query interface. This app stores no queryable business data, so the entity list is empty.\n" #
    "\n" #
    "### getApiDoc() : text (query)\n" #
    "Returns this document.\n" #
    "\n" #
    "## Units, encodings, lifecycle\n" #
    "\n" #
    "- Principals are Candid `principal` values. Text is UTF-8; the 500 limit counts characters, not bytes.\n" #
    "- Approval lifecycle: no entry -> `requestApproval` -> `pending` -> admin `setApproval` -> `approved` or `rejected`. `removeApproval` returns the user to no entry.\n" #
    "- No polling is needed except re-reading `isCallerApproved` to learn whether an admin has acted; once per page load or every 10-30 seconds is enough.\n" #
    "\n" #
    "## Gotchas\n" #
    "\n" #
    "- Approval endpoints report errors as traps (reject messages); `generatePosterCopy` reports expected failures as `err` text and traps only when inference credentials are missing.\n" #
    "- No polling is needed for poster copy: the update call returns the finished reply.\n" #
    "- Poster images are generated client-side from `scene`; no backend method generates or stores images or posters. Image generation can fail or be slow independently of this call."
  };
};
