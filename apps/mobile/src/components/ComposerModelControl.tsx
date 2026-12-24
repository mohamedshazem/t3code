import type { ProviderOptionSelection } from "@t3tools/contracts/model";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { ProviderDriverKind } from "@t3tools/contracts/providerInstance";
import { useGT, useMessages } from "gt-react-native";
import { useRef, useState } from "react";
import { Platform, useWindowDimensions, type ViewInstance } from "react-native";
import {
  buildTraitsTriggerDisplay,
  getDescriptorStringValue,
  getPromptControlledTraits,
  getTraitSelectChange,
  isReasoningSelect,
  selectableProviderOptionChoices,
} from "@t3tools/client-runtime/model-traits";
import type { ModelOption } from "../lib/modelOptions";
import { resolveProviderOptionDescriptors } from "../lib/providerOptions";
import { AppText as Text } from "./ui/AppText";
import { ComposerEffortPopover, type EffortPopoverFrame } from "./ComposerEffortPopover";
import { ComposerInlineControl } from "./ComposerToolbar";
import { ProviderIcon, ProviderInstanceIcon, providerInstanceNameLabel } from "./ProviderIcon";

export type ModelReasoningChange = {
  readonly prompt: string;
  readonly options: ReadonlyArray<ProviderOptionSelection>;
};

export function ComposerModelControl(props: {
  readonly modelOption: ModelOption | null;
  readonly selection: ModelSelection | null;
  readonly provider: ProviderDriverKind | undefined;
  readonly reportedSelection?: ModelSelection | null | undefined;
  readonly prompt: string;
  readonly surfaceColor: string;
  readonly disabled?: boolean;
  readonly size?: "regular" | "large";
  readonly iconOnly?: boolean;
  readonly onPress: () => void;
  readonly onReasoningChange?: ((change: ModelReasoningChange) => void) | undefined;
}) {
  const gt = useGT();
  const m = useMessages();
  const anchorRef = useRef<ViewInstance>(null);
  const [anchor, setAnchor] = useState<{
    readonly frame: EffortPopoverFrame;
    readonly modelKey: string;
    readonly viewport: string;
  } | null>(null);
  const { width, height } = useWindowDimensions();
  const viewport = `${width}:${height}`;
  const descriptors = resolveProviderOptionDescriptors({
    capabilities: props.modelOption?.capabilities,
    selections: props.selection?.options,
  });
  const promptTraits = getPromptControlledTraits(descriptors, props.prompt);
  const summary = props.provider
    ? buildTraitsTriggerDisplay(
        {
          descriptors,
          primarySelectDescriptorId: promptTraits.primarySelectDescriptor?.id ?? null,
          ultrathinkPromptControlled: promptTraits.ultrathinkPromptControlled,
          modelSelection: props.selection,
          reportedModelSelection: props.reportedSelection,
        },
        m,
      ).label
    : "";
  const badge = props.modelOption?.providerBadge;
  const label = props.modelOption?.label ?? props.selection?.model ?? gt`Choose model`;
  const providerNameLabel = badge
    ? providerInstanceNameLabel({
        provider: props.modelOption?.providerDriver,
        iconUrl: props.modelOption?.providerIconUrl,
        displayName: badge.displayName,
        showBadge: badge.showBadge,
      })
    : null;
  const shortLabel = props.modelOption?.shortName ?? label;
  const onReasoningChange = props.onReasoningChange;
  const reasoning =
    Platform.OS === "ios" && Platform.isPad && onReasoningChange && !props.disabled
      ? descriptors.find(isReasoningSelect)
      : undefined;
  const isPromptControlled = reasoning?.id === promptTraits.primarySelectDescriptor?.id;
  const choices =
    reasoning && !(isPromptControlled && promptTraits.ultrathinkInBodyText)
      ? selectableProviderOptionChoices(reasoning)
      : [];
  const modelKey = JSON.stringify([
    props.selection?.instanceId,
    props.selection?.model,
    reasoning?.id,
  ]);
  const canHold = reasoning !== undefined && choices.length > 0;
  if (anchor && (!canHold || anchor.modelKey !== modelKey || anchor.viewport !== viewport)) {
    setAnchor(null);
  }
  const open = () => {
    anchorRef.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        setAnchor({ frame: { x, y, width, height }, modelKey, viewport });
      }
    });
  };
  const close = () => setAnchor(null);
  const button = (
    <ComposerInlineControl
      accessibilityLabel={[
        gt`Model and reasoning settings`,
        label,
        badge?.showBadge ? badge.displayName : null,
        summary,
      ]
        .filter(Boolean)
        .join(", ")}
      size={props.size}
      disabled={props.disabled}
      emphasized
      renderIcon={(size) =>
        badge?.showBadge ? (
          <ProviderInstanceIcon
            iconUrl={props.modelOption?.providerIconUrl}
            provider={props.modelOption?.providerDriver}
            displayName={badge.displayName}
            accentColor={badge.accentColor}
            badgeText={badge.initials}
            showBadge
            surfaceColor={props.surfaceColor}
            size={size}
          />
        ) : (
          <ProviderIcon
            iconUrl={props.modelOption?.providerIconUrl}
            provider={props.modelOption?.providerDriver}
            size={size}
          />
        )
      }
      label={providerNameLabel ?? shortLabel}
      labelEllipsizeMode={providerNameLabel ? "middle" : undefined}
      iconOnly={props.iconOnly}
      suffixWidth={providerNameLabel ? 96 : undefined}
      suffix={
        providerNameLabel ? (
          <Text
            className={
              props.size === "large"
                ? "text-sm text-foreground-muted"
                : "text-xs text-foreground-muted"
            }
            numberOfLines={1}
          >
            {shortLabel}
            {summary ? ` · ${summary}` : ""}
          </Text>
        ) : summary ? (
          <Text
            className={
              props.size === "large"
                ? "text-sm text-foreground-muted"
                : "text-xs text-foreground-muted"
            }
            numberOfLines={1}
          >
            {summary}
          </Text>
        ) : undefined
      }
      maxWidth="100%"
      onPress={props.onPress}
      anchorRef={canHold ? anchorRef : undefined}
      onLongPress={canHold ? open : undefined}
      longPressLabel={canHold ? reasoning?.label : undefined}
    />
  );
  const showPopover =
    anchor &&
    reasoning &&
    onReasoningChange &&
    canHold &&
    anchor.modelKey === modelKey &&
    anchor.viewport === viewport;
  const current =
    isPromptControlled && promptTraits.ultrathinkPromptControlled
      ? null
      : getDescriptorStringValue(reasoning ?? null, props.selection, props.reportedSelection);
  return (
    <>
      {button}
      {showPopover ? (
        <ComposerEffortPopover
          anchor={anchor.frame}
          label={reasoning.label}
          choices={choices}
          current={current}
          onClose={close}
          onPick={(choiceId) => {
            close();
            const change = getTraitSelectChange(
              { ...promptTraits, descriptors },
              reasoning,
              props.prompt,
              choiceId,
            );
            if (change)
              onReasoningChange({ prompt: change.prompt, options: change.modelOptions ?? [] });
          }}
        />
      ) : null}
    </>
  );
}
