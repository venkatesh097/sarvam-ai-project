package com.sarvamenforcer.exception;

import lombok.Getter;

@Getter
public class DuplicateReceiptException extends RuntimeException {

    private final String imageSha256;
    private final Long existingExpenseId;

    public DuplicateReceiptException(String imageSha256, Long existingExpenseId) {
        super("Duplicate receipt detected. An expense with this image has already been recorded.");
        this.imageSha256 = imageSha256;
        this.existingExpenseId = existingExpenseId;
    }
}
