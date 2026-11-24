"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { formatPhoneInput } from "@/lib/phone"

const PhoneInput = React.forwardRef<HTMLInputElement, React.ComponentProps<typeof Input>>(
  ({ onChange, ...props }, ref) => (
    <Input
      ref={ref}
      type="tel"
      inputMode="numeric"
      autoComplete="tel"
      placeholder="(11) 99999-9999"
      maxLength={15}
      onChange={(e) => {
        e.target.value = formatPhoneInput(e.target.value)
        onChange?.(e)
      }}
      {...props}
    />
  ),
)
PhoneInput.displayName = "PhoneInput"

export { PhoneInput }
