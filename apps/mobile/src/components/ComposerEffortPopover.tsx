import { useRef, useState } from "react";
import { Pressable, ScrollView, View, type ViewInstance } from "react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { placeComposerEffortPopover, type EffortPopoverFrame } from "./composer-effort-placement";
import { AppText as Text } from "./ui/AppText";
import { SymbolView } from "./ui/AppSymbol";
import { WindowOverlay } from "./ui/WindowOverlay";

export type { EffortPopoverFrame } from "./composer-effort-placement";

const MARGIN = 12;
const ROW_HEIGHT = 44;
const HEADING_HEIGHT = 36;

export function ComposerEffortPopover(props: {
  readonly anchor: EffortPopoverFrame;
  readonly label: string;
  readonly choices: ReadonlyArray<{ readonly id: string; readonly label: string }>;
  readonly current: string | null;
  readonly onPick: (choice: string) => void;
  readonly onClose: () => void;
}) {
  const overlayRef = useRef<ViewInstance>(null);
  const [overlay, setOverlay] = useState<EffortPopoverFrame | null>(null);
  const keyboardHeight = useKeyboardState((state) => state.height);
  const insets = useSafeAreaInsets();
  const availableWidth = (overlay?.width ?? 0) - insets.left - insets.right - MARGIN * 2;
  const availableHeight =
    (overlay?.height ?? 0) - insets.top - Math.max(insets.bottom, keyboardHeight) - MARGIN * 2;
  const placement =
    overlay && availableWidth > 0 && availableHeight > 0
      ? placeComposerEffortPopover(
          { ...props.anchor, x: props.anchor.x - overlay.x, y: props.anchor.y - overlay.y },
          {
            x: insets.left + MARGIN,
            y: insets.top + MARGIN,
            width: availableWidth,
            height: availableHeight,
          },
          HEADING_HEIGHT + props.choices.length * ROW_HEIGHT + 2,
        )
      : null;
  return (
    <WindowOverlay background={null} onRequestClose={props.onClose}>
      <View
        className="absolute inset-0"
        collapsable={false}
        ref={overlayRef}
        onLayout={() => {
          overlayRef.current?.measureInWindow((x, y, width, height) => {
            setOverlay({ x, y, width, height });
          });
        }}
      >
        <Pressable className="absolute inset-0" accessible={false} onPress={props.onClose} />
        {placement ? (
          <ScrollView
            className="absolute rounded-2xl border border-border-subtle bg-card shadow-lg"
            style={placement}
            keyboardShouldPersistTaps="always"
            bounces={false}
          >
            <Text
              accessibilityRole="header"
              className="px-3 font-t3-semibold text-xs text-foreground-muted"
              style={{ height: HEADING_HEIGHT, paddingTop: 12 }}
              numberOfLines={1}
            >
              {props.label}
            </Text>
            {props.choices.map((choice) => {
              const selected = choice.id === props.current;
              return (
                <Pressable
                  key={choice.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  className="flex-row items-center gap-2 px-3 active:bg-subtle"
                  style={{ minHeight: ROW_HEIGHT }}
                  onPress={() => props.onPick(choice.id)}
                >
                  <Text className="min-w-0 flex-1 text-sm text-foreground">{choice.label}</Text>
                  {selected ? (
                    <SymbolView
                      name="checkmark"
                      size={14}
                      tintColorClassName="accent-primary"
                      type="monochrome"
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>
    </WindowOverlay>
  );
}
