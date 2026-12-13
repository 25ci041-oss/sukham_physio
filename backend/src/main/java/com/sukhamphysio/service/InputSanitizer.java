package com.sukhamphysio.service;

import com.sukhamphysio.exception.BadRequestException;

import java.util.regex.Pattern;

public final class InputSanitizer {

    private static final Pattern INDIAN_PHONE_PATTERN = Pattern.compile("^[6-9]\\d{9}$");
    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\p{Cntrl}&&[^\\r\\n\\t]]");

    private InputSanitizer() {}

    public static String cleanText(String input, int maxLength) {
        if (input == null) {
            return "";
        }
        String cleaned = CONTROL_CHARS.matcher(input).replaceAll("").trim();
        if (cleaned.length() > maxLength) {
            return cleaned.substring(0, maxLength).trim();
        }
        return cleaned;
    }

    public static String normalizeIndianPhone(String rawPhone) {
        if (rawPhone == null) {
            throw new BadRequestException("Phone number is required.");
        }
        String digits = rawPhone.replaceAll("[^0-9]", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        } else if (digits.length() == 11 && digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        if (!INDIAN_PHONE_PATTERN.matcher(digits).matches()) {
            throw new BadRequestException("Enter a valid 10-digit Indian mobile number.");
        }
        return digits;
    }

    public static String sanitizeCsvCell(String value) {
        if (value == null) {
            return "";
        }
        String trimmed = value.replace("\r", " ").replace("\n", " ");
        if (!trimmed.isEmpty()) {
            char first = trimmed.charAt(0);
            if (first == '=' || first == '+' || first == '-' || first == '@' || first == '\t') {
                trimmed = "'" + trimmed;
            }
        }
        return "\"" + trimmed.replace("\"", "\"\"") + "\"";
    }
}
