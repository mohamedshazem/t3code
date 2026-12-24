import type { ProviderOptionSelection } from "@t3tools/contracts/model";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { ProviderDriverKind } from "@t3tools/contracts/providerInstance";
import { useGT, useMessages } from "gt-react-native";
import { Platform } from "react-native";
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
import { Menu } from "./ui/Menu";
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
    />
  );
  const onReasoningChange = props.onReasoningChange;
  const reasoning =
    Platform.OS === "ios" && Platform.isPad && onReasoningChange && !props.disabled
      ? descriptors.find(isReasoningSelect)
      : undefined;
  if (
    !reasoning ||
    !onReasoningChange ||
    (reasoning.id === promptTraits.primarySelectDescriptor?.id && promptTraits.ultrathinkInBodyText)
  ) {
    return button;
  }
  const choices = selectableProviderOptionChoices(reasoning);
  if (choices.length === 0) return button;
  const current =
    reasoning.id === promptTraits.primarySelectDescriptor?.id &&
    promptTraits.ultrathinkPromptControlled
      ? null
      : getDescriptorStringValue(reasoning, props.selection, props.reportedSelection);
  return (
    <Menu
      shouldOpenOnLongPress
      title={reasoning.label}
      actions={choices.map((choice) => ({
        id: choice.id,
        title: choice.label,
        state: choice.id === current ? "on" : "off",
      }))}
      onPressAction={({ nativeEvent }) => {
        if (!choices.some((choice) => choice.id === nativeEvent.event)) return;
        const change = getTraitSelectChange(
          { ...promptTraits, descriptors },
          reasoning,
          props.prompt,
          nativeEvent.event,
        );
        if (change)
          onReasoningChange({ prompt: change.prompt, options: change.modelOptions ?? [] });
      }}
    >
      {button}
    </Menu>
  );
}
