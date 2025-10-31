/**
 * Auto-formatting utilities for Dominican ID documents
 * Provides real-time formatting for RNC and Cédula fields
 */

/**
 * Format RNC as user types
 * Formats to: XXX-XXXXX-X or XXX-XXXXXXXX-X (for longer RNCs)
 *
 * @param value - Raw input value
 * @returns Formatted RNC string
 */
export function formatRNC(value: string): string {
  // Remove all non-digit characters
  const digits = value.replace(/\D/g, '');

  // Limit to 12 digits maximum (3 + 5-8 + 1 = 9-12 total)
  const limitedDigits = digits.slice(0, 12);

  // Apply formatting based on length
  if (limitedDigits.length <= 3) {
    return limitedDigits;
  } else if (limitedDigits.length <= 8) {
    // Format: XXX-XXXXX (incomplete, still typing middle part)
    return `${limitedDigits.slice(0, 3)}-${limitedDigits.slice(3)}`;
  } else if (limitedDigits.length === 9) {
    // Format: XXX-XXXXX-X (minimum valid RNC: 3 + 5 + 1)
    return `${limitedDigits.slice(0, 3)}-${limitedDigits.slice(3, 8)}-${limitedDigits.slice(8)}`;
  } else {
    // Format: XXX-XXXXX-X to XXX-XXXXXXXX-X (9-12 digits)
    // Middle part is everything except first 3 and last 1
    const firstPart = limitedDigits.slice(0, 3);
    const middlePart = limitedDigits.slice(3, -1);
    const lastPart = limitedDigits.slice(-1);
    return `${firstPart}-${middlePart}-${lastPart}`;
  }
}

/**
 * Format Cédula as user types
 * Formats to: XXX-XXXXXXX-X
 *
 * @param value - Raw input value
 * @returns Formatted Cédula string
 */
export function formatCedula(value: string): string {
  // Remove all non-digit characters
  const digits = value.replace(/\D/g, '');

  // Limit to 11 digits maximum (3 + 7 + 1)
  const limitedDigits = digits.slice(0, 11);

  // Apply formatting based on length
  if (limitedDigits.length <= 3) {
    return limitedDigits;
  } else if (limitedDigits.length <= 10) {
    // Format: XXX-XXXXXXX
    return `${limitedDigits.slice(0, 3)}-${limitedDigits.slice(3)}`;
  } else {
    // Format: XXX-XXXXXXX-X
    return `${limitedDigits.slice(0, 3)}-${limitedDigits.slice(3, 10)}-${limitedDigits.slice(10)}`;
  }
}

/**
 * Handle input change for RNC field
 * Manages cursor position to ensure natural typing experience
 *
 * @param event - Input change event
 * @param onChange - Form field onChange handler
 */
export function handleRNCChange(
  event: React.ChangeEvent<HTMLInputElement>,
  onChange: (value: string) => void
) {
  const input = event.target;
  const cursorPosition = input.selectionStart || 0;
  const oldValue = input.value;
  const newValue = formatRNC(oldValue);

  // Calculate how many dashes were before cursor
  const dashesBefore = oldValue.slice(0, cursorPosition).split('-').length - 1;
  const dashesAfter = newValue.slice(0, cursorPosition).split('-').length - 1;

  // Adjust cursor position based on dash changes
  const cursorAdjustment = dashesAfter - dashesBefore;

  onChange(newValue);

  // Restore cursor position after React re-render
  setTimeout(() => {
    input.setSelectionRange(
      cursorPosition + cursorAdjustment,
      cursorPosition + cursorAdjustment
    );
  }, 0);
}

/**
 * Handle input change for Cédula field
 * Manages cursor position to ensure natural typing experience
 *
 * @param event - Input change event
 * @param onChange - Form field onChange handler
 */
export function handleCedulaChange(
  event: React.ChangeEvent<HTMLInputElement>,
  onChange: (value: string) => void
) {
  const input = event.target;
  const cursorPosition = input.selectionStart || 0;
  const oldValue = input.value;
  const newValue = formatCedula(oldValue);

  // Calculate how many dashes were before cursor
  const dashesBefore = oldValue.slice(0, cursorPosition).split('-').length - 1;
  const dashesAfter = newValue.slice(0, cursorPosition).split('-').length - 1;

  // Adjust cursor position based on dash changes
  const cursorAdjustment = dashesAfter - dashesBefore;

  onChange(newValue);

  // Restore cursor position after React re-render
  setTimeout(() => {
    input.setSelectionRange(
      cursorPosition + cursorAdjustment,
      cursorPosition + cursorAdjustment
    );
  }, 0);
}

/**
 * Handle paste event for RNC field
 * Ensures pasted content is properly formatted
 *
 * @param event - Clipboard paste event
 * @param onChange - Form field onChange handler
 */
export function handleRNCPaste(
  event: React.ClipboardEvent<HTMLInputElement>,
  onChange: (value: string) => void
) {
  event.preventDefault();
  const pastedText = event.clipboardData.getData('text');
  const formatted = formatRNC(pastedText);
  onChange(formatted);
}

/**
 * Handle paste event for Cédula field
 * Ensures pasted content is properly formatted
 *
 * @param event - Clipboard paste event
 * @param onChange - Form field onChange handler
 */
export function handleCedulaPaste(
  event: React.ClipboardEvent<HTMLInputElement>,
  onChange: (value: string) => void
) {
  event.preventDefault();
  const pastedText = event.clipboardData.getData('text');
  const formatted = formatCedula(pastedText);
  onChange(formatted);
}
