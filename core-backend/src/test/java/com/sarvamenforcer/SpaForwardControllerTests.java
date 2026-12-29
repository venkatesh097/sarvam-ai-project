package com.sarvamenforcer;

import com.sarvamenforcer.config.RateLimitAndSecurityHeadersFilter;
import com.sarvamenforcer.controller.HealthController;
import com.sarvamenforcer.controller.SpaForwardController;
import com.sarvamenforcer.controller.WellKnownController;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SpaForwardControllerTests {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(
                new SpaForwardController(),
                new HealthController(),
                new WellKnownController()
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

    @Test
    void assetLinksServesJsonAndPwaStaticPathsAreNotForwarded() throws Exception {
        mockMvc.perform(get("/.well-known/assetlinks.json"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$[0].target.namespace").value("android_app"))
                .andExpect(jsonPath("$[0].target.package_name").value("com.sarvamenforcer.app"))
                .andExpect(jsonPath("$[0].target.sha256_cert_fingerprints[0]").isNotEmpty());

        // Ensure SpaForwardController never intercepts service worker, offline page, or manifest.
        for (String pwaFile : new String[]{"/sw.js", "/offline.html", "/manifest.json"}) {
            mockMvc.perform(get(pwaFile))
                    .andExpect(status().isNotFound());
        }

        // Verify filter sets Cache-Control: no-cache on /sw.js and manifest-src 'self' in CSP.
        RateLimitAndSecurityHeadersFilter filter = new RateLimitAndSecurityHeadersFilter();
        MockHttpServletRequest swReq = new MockHttpServletRequest("GET", "/sw.js");
        MockHttpServletResponse swRes = new MockHttpServletResponse();
        filter.doFilter(swReq, swRes, new MockFilterChain());
        assertEquals("no-cache", swRes.getHeader("Cache-Control"));
        String csp = swRes.getHeader("Content-Security-Policy");
        assertNotNull(csp);
        assertTrue(csp.contains("manifest-src 'self'"));
        assertTrue(csp.contains("worker-src 'self' blob:"));
    }
}
