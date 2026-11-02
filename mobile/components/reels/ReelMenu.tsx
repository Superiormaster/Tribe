import { Pressable, Text, View } from "react-native";

interface Props {
  open: boolean;
  isOwner: boolean;
  reelId: number;
  username: string;
  onClose: () => void;
  onReport: () => void;
  onMute: () => void;
  onBlock: () => void;
  onDelete: () => void;
  onEdit: () => void;
}

export default function ReelMenu({
  open,
  isOwner,
  onClose,
  onReport,
  onMute,
  onBlock,
  onDelete,
  onEdit,
}: Props) {
  if (!open) return null;

  return (
    <View className="absolute bottom-14 right-3 z-50 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
      <View className="flex-col">
        {!isOwner && (
          <>
            <Pressable
              className="px-4 py-3 active:bg-gray-100 dark:active:bg-gray-700"
              onPress={onReport}
            >
              <Text className="text-sm text-gray-800 dark:text-gray-100">
                Report
              </Text>
            </Pressable>

            <Pressable
              className="px-4 py-3 active:bg-gray-100 dark:active:bg-gray-700"
              onPress={onMute}
            >
              <Text className="text-sm text-gray-800 dark:text-gray-100">
                Mute User
              </Text>
            </Pressable>

            <Pressable
              className="px-4 py-3 active:bg-gray-100 dark:active:bg-gray-700"
              onPress={onBlock}
            >
              <Text className="text-sm text-gray-800 dark:text-gray-100">
                Block User
              </Text>
            </Pressable>
          </>
        )}

        {isOwner && (
          <>
            <Pressable
              className="px-4 py-3 active:bg-gray-100 dark:active:bg-gray-700"
              onPress={onEdit}
            >
              <Text className="text-sm text-gray-700 dark:text-gray-200">
                Edit
              </Text>
            </Pressable>

            <Pressable
              className="px-4 py-3 active:bg-gray-100 dark:active:bg-gray-700"
              onPress={onDelete}
            >
              <Text className="text-sm text-red-600">
                Delete
              </Text>
            </Pressable>
          </>
        )}

        <Pressable
          className="bg-gray-100 px-4 py-3 active:bg-gray-200 dark:bg-gray-700 dark:active:bg-gray-600"
          onPress={onClose}
        >
          <Text className="text-sm font-medium text-gray-700 dark:text-gray-200">
            Close
          </Text>
        </Pressable>
      </View>
    </View>
  );
}