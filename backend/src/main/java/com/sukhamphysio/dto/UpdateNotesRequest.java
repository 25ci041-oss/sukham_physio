package com.sukhamphysio.dto;

import jakarta.validation.constraints.Size;

public record UpdateNotesRequest(
        @Size(max = 5000, message = "Doctor notes must be at most 5000 characters")
        String doctorNotes
) {}
