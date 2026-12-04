package com.example.petfinderbackend.controller;

import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PaginaController {

    @GetMapping({"/", "/index.html"})
    public String inicio(Authentication auth,
                         CsrfToken csrfToken,
                         Model model) {

        boolean esAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        model.addAttribute("username", auth.getName());
        model.addAttribute("usuario", auth.getName());
        model.addAttribute("esAdmin", esAdmin);
        model.addAttribute("rol", esAdmin ? "ADMIN" : "USER");

        model.addAttribute("_csrf", csrfToken);

        csrfToken.getToken();

        return "index";
    }
}