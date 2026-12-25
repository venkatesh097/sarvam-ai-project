package com.sarvamenforcer.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(DuplicateReceiptException.class)
    public ResponseEntity<Map<String, Object>> handleDuplicateReceipt(DuplicateReceiptException ex) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", "duplicate_receipt");
        body.put("message", ex.getMessage());
        body.put("imageSha256", ex.getImageSha256());
        if (ex.getExistingExpenseId() != null) {
            body.put("existingExpenseId", ex.getExistingExpenseId());
        }
        return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
    }

    @ExceptionHandler(AiServiceException.class)
    public ResponseEntity<Map<String, Object>> handleAiServiceError(AiServiceException ex) {
        return ResponseEntity.status(ex.getStatus()).body(Map.of(
                "error", "ai_service_error",
                "message", ex.getMessage()
        ));
    }

    @ExceptionHandler({IllegalArgumentException.class, MissingServletRequestPartException.class})
    public ResponseEntity<Map<String, Object>> handleBadRequest(Exception ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "error", "bad_request",
                "message", ex.getMessage() != null ? ex.getMessage() : "Invalid request."
        ));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> handleMaxUploadSize(MaxUploadSizeExceededException ex) {
        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE).body(Map.of(
                "error", "file_too_large",
                "message", "Uploaded file exceeds the 10MB limit."
        ));
    }
}
