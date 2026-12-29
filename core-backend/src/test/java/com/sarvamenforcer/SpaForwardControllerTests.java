package com.sarvamenforcer;

import com.sarvamenforcer.controller.HealthController;
import com.sarvamenforcer.controller.SpaForwardController;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SpaForwardControllerTests {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(
                new SpaForwardController(),
                new HealthController()
        ).build();
    }

    @Test
    void cleanSpaRoutesForwardToIndexHtml() throws Exception {
        String[] spaPaths = {
                "/app", "/app/",
                "/signin", "/signin/",
                "/login", "/login/",
                "/create-account", "/create-account/",
                "/signup", "/signup/",
                "/faq", "/faq/",
                "/privacy", "/privacy/"
        };
        for (String path : spaPaths) {
            mockMvc.perform(get(path))
                    .andExpect(status().isOk())
                    .andExpect(forwardedUrl("/index.html"));
        }
    }

    @Test
    void healthAndUnknownApiPathsAreNotForwardedToIndexHtml() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));

        mockMvc.perform(get("/api/does-not-exist"))
                .andExpect(status().isNotFound());
    }
}
