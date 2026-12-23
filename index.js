(function (exports) {
  "use strict";

  let unregisters = [];
  let fakes = [];

  const say = (m) => {
    try {
      vendetta.ui.toasts.showToast(String(m));
    } catch (e) {}
  };

  const TYPES = { friend: 1, incoming: 3, outgoing: 4 };

  const plugin = {
    onLoad() {
      try {
        const { registerCommand } = vendetta.commands;
        const { findByProps, findByStoreName } = vendetta.metro;

        const FluxDispatcher = findByProps("dispatch", "subscribe");
        const UserStore = findByStoreName("UserStore");
        const UserFetcher = findByProps("getUser", "fetchCurrentUser");

        unregisters.push(
          registerCommand({
            name: "fakereq",
            displayName: "fakereq",
            description: "Local fake friend request",
            displayDescription: "طلب صداقة وهمي (محلي)",
            applicationId: "-1",
            inputType: 1,
            type: 1,
            options: [
              {
                name: "id",
                displayName: "id",
                description: "User ID",
                displayDescription: "ايدي الشخص",
                type: 3,
                required: true,
              },
              {
                name: "type",
                displayName: "type",
                description: "outgoing / incoming / friend",
                displayDescription: "outgoing مرسل | incoming وارد | friend صديق",
                type: 3,
                required: false,
                choices: [
                  { name: "outgoing", displayName: "outgoing", value: "outgoing" },
                  { name: "incoming", displayName: "incoming", value: "incoming" },
                  { name: "friend", displayName: "friend", value: "friend" },
                ],
              },
            ],
            async execute(args) {
              const get = (n) => args.find((a) => a.name === n)?.value;
              const id = String(get("id") ?? "").trim();
              const kind = get("type") || "outgoing";

              let user = UserStore.getUser(id);
              if (!user) {
                try {
                  user = await UserFetcher.getUser(id);
                } catch (e) {
                  return say("❌ ما لقيت هذا الايدي");
                }
              }

              FluxDispatcher.dispatch({
                type: "RELATIONSHIP_ADD",
                relationship: {
                  id: user.id,
                  type: TYPES[kind] || 4,
                  user: {
                    id: user.id,
                    username: user.username,
                    global_name: user.globalName,
                    discriminator: user.discriminator,
                    avatar: user.avatar,
                  },
                  since: new Date().toISOString(),
                },
              });

              fakes.push(user.id);
              say("✅ انضاف وهمي (محلي)");
            },
          })
        );

        unregisters.push(
          registerCommand({
            name: "fakereqclear",
            displayName: "fakereqclear",
            description: "Remove local fake requests",
            displayDescription: "مسح الطلبات الوهمية",
            applicationId: "-1",
            inputType: 1,
            type: 1,
            options: [],
            execute() {
              const n = fakes.length;
              for (const id of fakes) {
                FluxDispatcher.dispatch({
                  type: "RELATIONSHIP_REMOVE",
                  relationship: { id },
                });
              }
              fakes = [];
              say("🗑️ انمسح " + n);
            },
          })
        );
      } catch (e) {
        say("FakeRequest خطأ: " + (e && e.message ? e.message : e));
      }
    },

    onUnload() {
      unregisters.forEach((u) => {
        try {
          u && u();
        } catch (e) {}
      });
      unregisters = [];
    },
  };

  exports.default = plugin;
  Object.defineProperty(exports, "__esModule", { value: true });
  return exports;
})({});
