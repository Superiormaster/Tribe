import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { Search } from "lucide-react-native";

import emojiData from "unicode-emoji-json/data-by-emoji.json";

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

type EmojiSourceItem = {
  name: string;
  slug?: string;
  group?: string;
  skin_tone_support?: boolean;
};

type EmojiListRow =
  | {
      type: "header";
      group: string;
    }
  | {
      type: "emojis";
      group: string;
      items: EmojiItem[];
    };

const rawEmojiData = emojiData as Record<
  string,
  EmojiSourceItem
>;

const data: EmojiGroup = Object.entries(
  rawEmojiData
).reduce<EmojiGroup>((groups, [emoji, item]) => {
  const groupName = item.group;

  if (!groupName) {
    return groups;
  }

  if (!groups[groupName]) {
    groups[groupName] = [];
  }

  groups[groupName].push({
    emoji,
    name: item.name,
    slug: item.slug,
    group: groupName,
    skin_tone_support: item.skin_tone_support,
  });

  return groups;
}, {});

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
  
  const emojiListRef = React.useRef<FlatList<EmojiListRow>>(null);

  const groupOffsets = React.useRef<Record<string, number>>({});

  const [recentEmojis, setRecentEmojis] =
    useState<string[]>([]);

  const groups = useMemo(() => {
    const availableGroups = Object.keys(data);
  
    const orderedGroups = GROUP_ORDER.filter((group) =>
      availableGroups.includes(group)
    );
  
    const additionalGroups = availableGroups.filter(
      (group) => !GROUP_ORDER.includes(group)
    );
  
    return [...orderedGroups, ...additionalGroups];
  }, []);

  /**
   * All emojis for the currently selected
   * category/search.
   */
  const allEmojiRows = useMemo<EmojiListRow[]>(() => {
    const rows: EmojiListRow[] = [];
  
    groups.forEach((group) => {
      const items = data[group] ?? [];
  
      if (!items.length) return;
  
      rows.push({
        type: "header",
        group,
      });
  
      for (let i = 0; i < items.length; i += 7) {
        rows.push({
          type: "emojis",
          group,
          items: items.slice(i, i + 7),
        });
      }
    });
  
    return rows;
  }, [groups]);
  
  const scrollToGroup = (group: string) => {
    const index = allEmojiRows.findIndex(
      (row) =>
        row.type === "header" &&
        row.group === group
    );
  
    if (index === -1) return;
  
    setActiveGroup(group);
  
    emojiListRef.current?.scrollToIndex({
      index,
      animated: true,
      viewPosition: 0,
    });
  };
  
  const onViewableItemsChanged = React.useRef(
    ({ viewableItems }: any) => {
      const visibleRows = viewableItems
        .filter(
          (item: any) =>
            item.isViewable && item.item?.group
        )
        .sort(
          (a: any, b: any) => a.index - b.index
        );
  
      if (visibleRows.length > 0) {
        setActiveGroup(visibleRows[0].item.group);
      }
    }
  ).current;
  
  const viewabilityConfig = React.useRef({
    itemVisiblePercentThreshold: 20,
  }).current;
  
  const emojis = useMemo<EmojiItem[]>(() => {
    const query = search.trim().toLowerCase();
  
    if (query) {
      return Object.values(data)
        .flat()
        .filter(
          (item) =>
            item.name.toLowerCase().includes(query) ||
            item.slug?.toLowerCase().includes(query)
        );
    }
  
    if (activeGroup === "Recent") {
      return [];
    }
  
    return data[activeGroup] ?? [];
  }, [search, activeGroup, recentEmojis]);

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
  
  console.log("[EMOJI DEBUG]", {
    groups: Object.keys(data),
    activeGroup,
    emojiCount: data[activeGroup]?.length,
    firstEmoji: data[activeGroup]?.[0],
  });

  return (
    <View className="flex-1 overflow-hidden rounded-2xl bg-white dark:bg-[#202c33]">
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
            onSubmitEditing={() => {}}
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
              setShowSkinTones((previous) => !previous)
            }
            accessibilityLabel="Choose emoji skin tone"
            className="absolute right-3 top-1 z-50 h-9 w-9 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
          >
            <Text className="text-xl">🎨</Text>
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
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 8,
              paddingVertical: 6,
            }}
            renderItem={({ item }) => {
              const selected = item === activeGroup;
          
              const icon =
                item === "Recent"
                  ? "🕘"
                  : GROUP_ICONS[item] ?? "•";
          
              return (
                <Pressable
                  onPress={() => {
                    if (item === "Recent") {
                      setActiveGroup("Recent");
                    } else {
                      scrollToGroup(item);
                    }
                  }}
                  className={`mr-2 h-10 min-w-10 items-center justify-center rounded-xl px-2 ${
                    selected
                      ? "bg-indigo-600"
                      : "bg-gray-200 dark:bg-gray-800"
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
      {activeGroup === "Recent" && !search.trim() ? (
        <FlatList
          data={recentEmojis}
          keyExtractor={(item, index) =>
            `${item}-${index}`
          }
          numColumns={7}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={{
            paddingVertical: 8,
          }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleRecentPress(item)}
              style={{
                width: `${100 / 7}%`,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 27 }}>
                {item}
              </Text>
            </Pressable>
          )}
        />
      ) : search.trim() ? (
        <FlatList
          data={emojis}
          keyExtractor={(item, index) =>
            `${item.emoji}-${index}`
          }
          numColumns={7}
          keyboardShouldPersistTaps="always"
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleEmojiPress(item)}
              style={{
                width: `${100 / 7}%`,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 27 }}>
                {item.emoji}
              </Text>
            </Pressable>
          )}
        />
      ) : (
        <FlatList
          ref={emojiListRef}
          data={allEmojiRows}
          keyExtractor={(item, index) =>
            `${item.group}-${item.type}-${index}`
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          onScrollToIndexFailed={(info) => {
            setTimeout(() => {
              emojiListRef.current?.scrollToOffset({
                offset: info.averageItemLength * info.index,
                animated: true,
              });
            }, 100);
          }}
          contentContainerStyle={{
            paddingBottom: 12,
          }}
          renderItem={({ item }) => {
            if (item.type === "header") {
              return (
                <View className="bg-white py-2 dark:bg-[#202c33]">
                  <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">
                    {item.group}
                  </Text>
                </View>
              );
            }
      
            return (
              <View className="flex-row">
                {item.items.map((emojiItem) => (
                  <Pressable
                    key={emojiItem.emoji}
                    onPress={() =>
                      handleEmojiPress(emojiItem)
                    }
                    style={{
                      width: `${100 / 7}%`,
                      height: 48,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    accessibilityLabel={emojiItem.name}
                  >
                    <Text
                      style={{
                        fontSize: 27,
                        includeFontPadding: false,
                      }}
                    >
                      {emojiItem.emoji}
                    </Text>
                  </Pressable>
                ))}
              </View>
            );
          }}
        />
      )}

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