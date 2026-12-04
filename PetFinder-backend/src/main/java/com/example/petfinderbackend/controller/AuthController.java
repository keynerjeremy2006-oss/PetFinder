package com.example.petfinderbackend.controller;

import com.example.petfinderbackend.service.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthController(
            AuthenticationManager authenticationManager,
            JwtService jwtService) {

        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody Map<String, String> datos) {

        try {
            var auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            datos.get("username"),
                            datos.get("password")
                    )
            );

            UserDetails usuario =
                    (UserDetails) auth.getPrincipal();

            String token = jwtService.generarToken(usuario);

            return ResponseEntity.ok(Map.of(
                    "token", token,
                    "username", usuario.getUsername(),
                    "roles", usuario.getAuthorities()
            ));

        } catch (AuthenticationException e) {
            return ResponseEntity.status(401)
                    .body(Map.of(
                            "mensaje", "Credenciales incorrectas"
                    ));
        }
    }
}