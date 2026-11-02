import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { Search } from "lucide-react-native";

import emojiData from "unicode-emoji-json/data-by-group.json";

type Props = {
  onEmojiSelect: (emoji: string) => void;
};

type EmojiItem = {
  emoji: string;
  name: string;
  slug?: string;
  group?: string;
  skin_tone_support?: boolean;
};

type EmojiGroup = Record<string, EmojiItem[]>;

const data = emojiData as EmojiGroup;

/**
 * Unicode skin-tone modifiers.
 *
 * Fitzpatrick:
 * 1-2 = default/light
 * 3   = medium-light
 * 4   = medium
 * 5   = medium-dark
 * 6   = dark
 */
const SKIN_TONES = [
  {
    label: "Default",
    emoji: "👍",
    modifier: "",
  },
  {
    label: "Light",
    emoji: "👍🏻",
    modifier: "\u{1F3FB}",
  },
  {
    label: "Medium-Light",
    emoji: "👍🏼",
    modifier: "\u{1F3FC}",
  },
  {
    label: "Medium",
    emoji: "👍🏽",
    modifier: "\u{1F3FD}",
  },
  {
    label: "Medium-Dark",
    emoji: "👍🏾",
    modifier: "\u{1F3FE}",
  },
  {
    label: "Dark",
    emoji: "👍🏿",
    modifier: "\u{1F3FF}",
  },
];

const GROUP_ORDER = [
  "Smileys & Emotion",
  "People & Body",
  "Animals & Nature",
  "Food & Drink",
  "Travel & Places",
  "Activities",
  "Objects",
  "Symbols",
  "Flags",
];

const GROUP_ICONS: Record<string, string> = {
  "Smileys & Emotion": "😀",
  "People & Body": "👋",
  "Animals & Nature": "🐻",
  "Food & Drink": "🍔",
  "Travel & Places": "🚗",
  Activities: "⚽",
  Objects: "💡",
  Symbols: "❤️",
  Flags: "🏳️",
};

const MAX_RECENT = 30;

/**
 * Emoji characters that can receive a Fitzpatrick
 * skin-tone modifier.
 */
const SKIN_TONE_BASES = new Set([
  "👋",
  "🤚",
  "🖐️",
  "✋",
  "🖖",
  "👌",
  "🤌",
  "🤏",
  "✌️",
  "🤞",
  "🫰",
  "🤟",
  "🤘",
  "🤙",
  "👈",
  "👉",
  "👆",
  "👇",
  "☝️",
  "👍",
  "👎",
  "✊",
  "👊",
  "🤛",
  "🤜",
  "👏",
  "🙌",
  "👐",
  "🤲",
  "🤝",
  "🙏",
  "✍️",
  "💅",
  "🤳",
  "💪",
  "🫶",
  "🧑",
  "👨",
  "👩",
  "👴",
  "👵",
  "👮",
  "👷",
  "💂",
  "🕵️",
  "👩‍⚕️",
  "👨‍⚕️",
  "👩‍🎓",
  "👨‍🎓",
  "👩‍🏫",
  "👨‍🏫",
  "👩‍⚖️",
  "👨‍⚖️",
  "👩‍🌾",
  "👨‍🌾",
  "👩‍🍳",
  "👨‍🍳",
  "👩‍🔧",
  "👨‍🔧",
  "👩‍🏭",
  "👨‍🏭",
  "👩‍💻",
  "👨‍💻",
  "👩‍🎤",
  "👨‍🎤",
  "👩‍🎨",
  "👨‍🎨",
  "👩‍✈️",
  "👨‍✈️",
  "👩‍🚀",
  "👨‍🚀",
  "👩‍🚒",
  "👨‍🚒",
]);

/**
 * Remove an existing skin-tone modifier before applying
 * the currently selected tone.
 */
function removeSkinTone(emoji: string) {
  return emoji.replace(/[\u{1F3FB}-\u{1F3FF}]/gu, "");
}

/**
 * Applies a Fitzpatrick modifier to an emoji.
 *
 * For simple emojis:
 *   👍 + 🏽 => 👍🏽
 *
 * For ZWJ sequences:
 *   👩‍💻 + 🏽 => 👩🏽‍💻
 *
 * This inserts the modifier after the first
 * skin-tone-capable human component.
 */
function applySkinTone(
  emoji: string,
  modifier: string
) {
  const cleanEmoji = removeSkinTone(emoji);

  if (!modifier) {
    return cleanEmoji;
  }

  if (!SKIN_TONE_BASES.has(cleanEmoji)) {
    return cleanEmoji;
  }

  /**
   * Handle ZWJ sequences.
   *
   * Example:
   * 👩‍💻
   *
   * becomes:
   * 👩🏽‍💻
   */
  const parts = cleanEmoji.split("\u200D");

  if (parts.length > 1) {
    const first = parts[0];

    return [
      first,
      modifier,
      ...parts.slice(1),
    ].join("\u200D");
  }

  /**
   * Handle variation selector.
   *
   * Example:
   * 🖐️
   *
   * The modifier needs to sit before the
   * variation selector.
   */
  const variationIndex =
    cleanEmoji.indexOf("\uFE0F");

  if (variationIndex !== -1) {
    return (
      cleanEmoji.slice(0, variationIndex) +
      modifier +
      cleanEmoji.slice(variationIndex)
    );
  }

  return cleanEmoji + modifier;
}

export default function EmojiSection({
  onEmojiSelect,
}: Props) {
  const [activeGroup, setActiveGroup] =
    useState("Smileys & Emotion");

  const [search, setSearch] = useState("");

  const [selectedTone, setSelectedTone] =
    useState("");

  const [showSkinTones, setShowSkinTones] =
    useState(false);

  const [recentEmojis, setRecentEmojis] =
    useState<string[]>([]);

  const groups = useMemo(() => {
    const availableGroups = Object.keys(data);

    return GROUP_ORDER.filter((group) =>
      availableGroups.includes(group)
    );
  }, []);

  /**
   * All emojis for the currently selected
   * category/search.
   */
  const emojis = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (query) {
      return Object.values(data)
        .flat()
        .filter((item) => {
          const name =
            item.name?.toLowerCase() ?? "";

          const slug =
            item.slug?.toLowerCase() ?? "";

          return (
            name.includes(query) ||
            slug.includes(query)
          );
        });
    }

    if (activeGroup === "Recent") {
      return recentEmojis
        .map((emoji) => ({
          emoji,
          name: emoji,
          group: "Recent",
        }));
    }

    return data[activeGroup] ?? [];
  }, [
    activeGroup,
    recentEmojis,
    search,
  ]);

  /**
   * Select an emoji.
   *
   * Applies the currently selected skin tone
   * when the emoji supports it.
   */
  const handleEmojiPress = (
    item: EmojiItem
  ) => {
    const baseEmoji = item.emoji;

    const supportsTone =
      item.skin_tone_support ||
      SKIN_TONE_BASES.has(
        removeSkinTone(baseEmoji)
      );

    const finalEmoji = supportsTone
      ? applySkinTone(
          baseEmoji,
          selectedTone
        )
      : baseEmoji;

    /**
     * Put newest emoji first.
     *
     * Remove duplicates.
     */
    setRecentEmojis((previous) => {
      const next = [
        finalEmoji,
        ...previous.filter(
          (emoji) => emoji !== finalEmoji
        ),
      ];

      return next.slice(0, MAX_RECENT);
    });

    onEmojiSelect(finalEmoji);
  };

  /**
   * Recent emoji can also be selected directly.
   */
  const handleRecentPress = (
    emoji: string
  ) => {
    setRecentEmojis((previous) => {
      const next = [
        emoji,
        ...previous.filter(
          (item) => item !== emoji
        ),
      ];

      return next.slice(0, MAX_RECENT);
    });

    onEmojiSelect(emoji);
  };

  /**
   * Select skin tone.
   */
  const handleToneSelect = (
    modifier: string
  ) => {
    setSelectedTone(modifier);
    setShowSkinTones(false);
  };

  return (
    <View className="h-full overflow-hidden rounded-2xl bg-white dark:bg-[#202c33]">
      {/* Search */}
      <View className="px-3 pb-2 pt-3">
        <View className="flex-row items-center rounded-xl bg-gray-100 px-3 dark:bg-[#111b21]">
          <Search
            size={18}
            color="#9ca3af"
          />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search emoji"
            placeholderTextColor="#9ca3af"
            autoCorrect={false}
            autoCapitalize="none"
            className="ml-2 flex-1 py-2 text-gray-900 dark:text-white"
          />
        </View>
      </View>

      {/* Skin tone selector */}
      {!search.trim() && (
        <View className="relative">
          <Pressable
            onPress={() =>
              setShowSkinTones(
                (previous) => !previous
              )
            }
            className="absolute right-3 top-1 z-50 h-9 w-9 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
          >
            <Text className="text-xl">
              {selectedTone
                ? `👍${selectedTone}`
                : "👍"}
            </Text>
          </Pressable>

          {showSkinTones && (
            <View className="absolute right-3 top-11 z-50 flex-row rounded-xl border border-gray-200 bg-white p-2 shadow-lg dark:border-gray-700 dark:bg-[#202c33]">
              {SKIN_TONES.map((tone) => (
                <Pressable
                  key={tone.label}
                  onPress={() =>
                    handleToneSelect(
                      tone.modifier
                    )
                  }
                  className={`mx-0.5 h-11 w-11 items-center justify-center rounded-lg ${
                    selectedTone ===
                    tone.modifier
                      ? "bg-indigo-100 dark:bg-indigo-900"
                      : "active:bg-gray-100 dark:active:bg-gray-800"
                  }`}
                  accessibilityLabel={
                    tone.label
                  }
                >
                  <Text className="text-2xl">
                    {tone.emoji}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Categories */}
      {!search.trim() && (
        <View className="border-b border-gray-200 dark:border-gray-700">
          <FlatList
            horizontal
            data={[
              ...(recentEmojis.length > 0
                ? ["Recent"]
                : []),
              ...groups,
            ]}
            keyExtractor={(item) => item}
            showsHorizontalScrollIndicator={
              false
            }
            contentContainerStyle={{
              paddingHorizontal: 8,
              paddingBottom: 8,
            }}
            renderItem={({ item }) => {
              const selected =
                item === activeGroup;

              const icon =
                item === "Recent"
                  ? "🕘"
                  : GROUP_ICONS[item] ?? "•";

              return (
                <Pressable
                  onPress={() =>
                    setActiveGroup(item)
                  }
                  className={`mr-2 h-10 min-w-10 items-center justify-center rounded-xl px-2 ${
                    selected
                      ? "bg-indigo-600"
                      : "bg-gray-100 dark:bg-gray-800"
                  }`}
                  accessibilityLabel={item}
                >
                  <Text className="text-xl">
                    {icon}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>
      )}

      {/* Emoji Grid */}
      <FlatList
        data={emojis}
        keyExtractor={(item, index) =>
          `${item.emoji}-${index}`
        }
        numColumns={7}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 6,
          paddingVertical: 8,
        }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              if (
                activeGroup === "Recent" &&
                !search.trim()
              ) {
                handleRecentPress(
                  item.emoji
                );
              } else {
                handleEmojiPress(item);
              }
            }}
            className="h-12 flex-1 items-center justify-center rounded-lg active:bg-gray-200 dark:active:bg-gray-700"
            accessibilityLabel={item.name}
          >
            <Text className="text-[27px]">
              {item.emoji}
            </Text>
          </Pressable>
        )}
      />

      {/* Empty search state */}
      {emojis.length === 0 && (
        <View className="absolute inset-x-0 bottom-0 top-28 items-center justify-center">
          <Text className="text-gray-500 dark:text-gray-400">
            No emojis found
          </Text>
        </View>
      )}
    </View>
  );
}