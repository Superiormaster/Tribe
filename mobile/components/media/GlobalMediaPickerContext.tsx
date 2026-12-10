import React, {
createContext,
useCallback,
useContext,
useRef,
useState,
ReactNode,
} from "react";

import GlobalMediaPickerModal from "./GlobalMediaPickerModal";

export type SelectedMedia = {
uri: string;
name: string;

type: "image" | "video" | "file";

mimeType?: string;

width?: number;
height?: number;
duration?: number;
path?: string;
size?: number;
};

export type PickerType =
| "image"
| "video"
| "file"
| "both";

export type PickerOptions = {
type: PickerType;
multiple?: boolean;
};

export type MediaPickerResult =
| SelectedMedia
| SelectedMedia[]
| null;

type MediaPickerContextType = {
openMediaPicker: {
(
options: PickerOptions & {
multiple: true;
}
): Promise<SelectedMedia[] | null>;

(
  options: PickerOptions & {
    multiple?: false;
  }
): Promise<SelectedMedia | null>;

};
};

const MediaPickerContext =
createContext<MediaPickerContextType | null>(
null
);

export function GlobalMediaPickerProvider({
children,
}: {
children: ReactNode;
}) {
const [visible, setVisible] =
useState(false);

const [options, setOptions] =
useState<PickerOptions>({
type: "both",
multiple: false,
});

const resolver = useRef<
((result: MediaPickerResult) => void) | null

>(null);

const openMediaPicker = useCallback(
(newOptions: PickerOptions) => {
return new Promise<MediaPickerResult>(
(resolve) => {
// Prevent an unresolved previous request.
if (resolver.current) {
resolver.current(null);
}

      resolver.current = resolve;

      setOptions({
        ...newOptions,
        multiple: newOptions.multiple ?? false,
      });

      setVisible(true);
    }
  );
},
[]

);

const finishSelection = useCallback(
(media: MediaPickerResult) => {
resolver.current?.(media);

  resolver.current = null;

  setVisible(false);
},
[]

);

return (
<MediaPickerContext.Provider
value={{
openMediaPicker:
openMediaPicker as MediaPickerContextType["openMediaPicker"],
}}
>
{children}

  <GlobalMediaPickerModal
    visible={visible}
    options={options}
    onSelect={finishSelection}
    onClose={() =>
      finishSelection(null)
    }
  />
</MediaPickerContext.Provider>

);
}

export function useMediaPicker() {
const context =
useContext(MediaPickerContext);

if (!context) {
throw new Error(
"useMediaPicker must be used inside GlobalMediaPickerProvider"
);
}

return context;
}