package com.example.petfinderbackend.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;

@Service
public class JwtService {

    @Value("${jwt.secret}")
    private String secret;

    @Value("${jwt.expiration}")
    private long expiration;

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(
                Decoders.BASE64.decode(secret)
        );
    }

    public String generarToken(UserDetails usuario) {

        return Jwts.builder()
                .subject(usuario.getUsername())
                .claim("roles", usuario.getAuthorities()
                        .stream()
                        .map(a -> a.getAuthority())
                        .toList())
                .issuedAt(new Date())
                .expiration(new Date(
                        System.currentTimeMillis() + expiration))
                .signWith(getSigningKey())
                .compact();
    }

    private Claims extraerClaims(String token) {

        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public String extraerUsername(String token) {
        return extraerClaims(token).getSubject();
    }

    public boolean tokenExpirado(String token) {
        return extraerClaims(token)
                .getExpiration()
                .before(new Date());
    }

    public boolean validarToken(String token,
                                UserDetails usuario) {
        try {
            return extraerUsername(token)
                    .equals(usuario.getUsername())
                    && !tokenExpirado(token);
        } catch (Exception e) {
            return false;
        }
    }
}