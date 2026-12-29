package com.sarvamenforcer.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Explicit SPA route forwarding for clean client-side paths (compatible with
 * Spring Boot 4 / PathPatternParser). Never uses wildcard/regex patterns so
 * /api/**, /health, and static asset 404s remain untouched.
 */
@Controller
public class SpaForwardController {

    @GetMapping({
            "/app", "/app/",
            "/signin", "/signin/",
            "/login", "/login/",
            "/create-account", "/create-account/",
            "/signup", "/signup/",
            "/faq", "/faq/",
            "/privacy", "/privacy/"
    })
    public String forwardToSpa() {
        return "forward:/index.html";
    }
}
