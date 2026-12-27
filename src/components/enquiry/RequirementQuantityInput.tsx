"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { RequirementItem } from "@/models/inquiry.model";
import { Input, type InputProps } from "@/components/ui/input";

interface RequirementQuantityInputProps
  extends Pick<InputProps, "id" | "name" | "className"> {
  item: RequirementItem;
  onCommit: (key: string, quantity: number) => void;
}

/**
 * Saving a quantity raises it to the minimum order quantity, so partial input
 * ("2" on the way to "250") is kept as a draft until it is valid or the
 * customer leaves the field.
 */
export function RequirementQuantityInput({
  item,
  onCommit,
  ...inputProps
}: RequirementQuantityInputProps) {
  // `quantity` is the saved value the draft belongs to. If the saved value then
  // changes elsewhere (the +/- buttons, another tab), the draft is outdated.
  const [draft, setDraft] = useState<{ text: string; quantity: number } | null>(
    null
  );
  const minQty = item.moq && item.moq > 0 ? item.moq : 1;
  const activeDraft = draft?.quantity === item.quantity ? draft : null;

  const handleChange = (text: string) => {
    const parsed = Number(text);
    const isValid = Number.isFinite(parsed) && parsed >= minQty;
    setDraft({ text, quantity: isValid ? parsed : item.quantity });
    if (isValid) onCommit(item.key, parsed);
  };

  const finishEditing = () => {
    const parsed = Number(activeDraft?.text);
    if (parsed > 0 && parsed < minQty) {
      toast.info(
        `Minimum quantity for ${item.productName} is ${minQty} ${item.unit}.`
      );
      onCommit(item.key, minQty);
    }
    setDraft(null);
  };

  return (
    <Input
      {...inputProps}
      type="number"
      min={minQty}
      aria-label={`Quantity for ${item.productName}`}
      value={activeDraft?.text ?? item.quantity}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={finishEditing}
      onKeyDown={(e) => {
        if (e.key === "Enter") finishEditing();
      }}
    />
  );
}
