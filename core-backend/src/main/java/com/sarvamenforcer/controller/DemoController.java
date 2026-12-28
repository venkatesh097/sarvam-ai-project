package com.sarvamenforcer.controller;

import com.sarvamenforcer.config.BudgetSeeder;
import com.sarvamenforcer.dto.AssistantResponse;
import com.sarvamenforcer.dto.ConfirmExpenseResponse;
import com.sarvamenforcer.dto.DemoResetResponse;
import com.sarvamenforcer.dto.ReceiptUploadResponse;
import com.sarvamenforcer.dto.VoiceUploadResponse;
import com.sarvamenforcer.service.AssistantService;
import com.sarvamenforcer.service.AuthService;
import com.sarvamenforcer.service.ExpenseService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;

@RestController
@RequestMapping("/api/demo")
@RequiredArgsConstructor
public class DemoController {

    private static final String DEMO_RECEIPT_PATH = "demo-samples/invoice2.jpg";
    private static final String DEMO_DUPLICATE_PATH = "demo-samples/invoice4.jpg";
    private static final String DEMO_VOICE_PATH = "demo-samples/demo_voice_hinglish.wav";

    private final ExpenseService expenseService;
    private final AssistantService assistantService;
    private final AuthService authService;

    @PostMapping("/receipt")
    public ResponseEntity<ReceiptUploadResponse> demoReceipt(
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            @RequestParam(value = "languageCode", defaultValue = ExpenseService.DEFAULT_ROAST_LANGUAGE) String languageCode,
            @RequestParam(value = "persona", defaultValue = ExpenseService.DEFAULT_PERSONA) String persona,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        byte[] bytes = loadDemoAsset(DEMO_RECEIPT_PATH);
        expenseService.deleteReceiptByUserAndSha256(effectiveUserId, bytes);
        MultipartFile file = new ClasspathMultipartFile("file", "invoice2.jpg", "image/jpeg", bytes);
        ReceiptUploadResponse response = expenseService.ingestReceipt(
                file, effectiveUserId, ExpenseService.DEFAULT_OCR_LANGUAGE, languageCode, persona
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/voice")
    public ResponseEntity<VoiceUploadResponse> demoVoice(
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            @RequestParam(value = "languageCode", defaultValue = ExpenseService.DEFAULT_ROAST_LANGUAGE) String languageCode,
            @RequestParam(value = "persona", defaultValue = ExpenseService.DEFAULT_PERSONA) String persona,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        byte[] bytes = loadDemoAsset(DEMO_VOICE_PATH);
        MultipartFile file = new ClasspathMultipartFile("file", "demo_voice_hinglish.wav", "audio/wav", bytes);
        VoiceUploadResponse response = expenseService.ingestVoice(file, effectiveUserId, languageCode, persona);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/court")
    public AssistantResponse demoCourt(
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            @RequestParam(value = "languageCode", defaultValue = ExpenseService.DEFAULT_ROAST_LANGUAGE) String languageCode,
            @RequestParam(value = "persona", defaultValue = ExpenseService.DEFAULT_PERSONA) String persona,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        return assistantService.runDemoCourt(effectiveUserId, languageCode, persona);
    }

    @PostMapping("/ask-ledger")
    public AssistantResponse demoAskLedger(
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            @RequestParam(value = "languageCode", defaultValue = ExpenseService.DEFAULT_ROAST_LANGUAGE) String languageCode,
            @RequestParam(value = "persona", defaultValue = ExpenseService.DEFAULT_PERSONA) String persona,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        return assistantService.runDemoAskLedger(effectiveUserId, languageCode, persona);
    }

    @PostMapping("/duplicate")
    public ResponseEntity<ReceiptUploadResponse> demoDuplicate(
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            @RequestParam(value = "persona", defaultValue = ExpenseService.DEFAULT_PERSONA) String persona,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        byte[] bytes = loadDemoAsset(DEMO_DUPLICATE_PATH);
        expenseService.ensureDuplicateSeedExists(effectiveUserId, bytes);
        MultipartFile file = new ClasspathMultipartFile("file", "invoice4.jpg", "image/jpeg", bytes);
        ReceiptUploadResponse response = expenseService.ingestReceipt(
                file, effectiveUserId, ExpenseService.DEFAULT_OCR_LANGUAGE, ExpenseService.DEFAULT_ROAST_LANGUAGE, persona
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/low-confidence")
    public ResponseEntity<ConfirmExpenseResponse> demoLowConfidence(
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        ConfirmExpenseResponse response = expenseService.createLowConfidenceDemoExpense(effectiveUserId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/reset")
    public DemoResetResponse demoReset(
            @RequestParam(value = "userId", defaultValue = BudgetSeeder.DEMO_USER_ID) String userId,
            HttpServletRequest httpRequest
    ) {
        String effectiveUserId = authService.resolveUserId(httpRequest, userId);
        return expenseService.resetDemoUser(effectiveUserId);
    }

    private byte[] loadDemoAsset(String classpathLocation) {
        ClassPathResource resource = new ClassPathResource(classpathLocation);
        try (InputStream in = resource.getInputStream()) {
            return in.readAllBytes();
        } catch (IOException ex) {
            throw new IllegalStateException("Missing bundled demo asset: " + classpathLocation, ex);
        }
    }

    private record ClasspathMultipartFile(
            String name,
            String originalFilename,
            String contentType,
            byte[] content
    ) implements MultipartFile {

        @Override
        public String getName() {
            return name;
        }

        @Override
        public String getOriginalFilename() {
            return originalFilename;
        }

        @Override
        public String getContentType() {
            return contentType;
        }

        @Override
        public boolean isEmpty() {
            return content.length == 0;
        }

        @Override
        public long getSize() {
            return content.length;
        }

        @Override
        public byte[] getBytes() {
            return content.clone();
        }

        @Override
        public InputStream getInputStream() {
            return new ByteArrayInputStream(content);
        }

        @Override
        public void transferTo(File dest) throws IOException {
            Files.write(dest.toPath(), content);
        }
    }
}
