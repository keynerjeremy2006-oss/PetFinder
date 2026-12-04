package com.example.petfinderbackend.config;

import com.example.petfinderbackend.model.Rol;
import com.example.petfinderbackend.model.Usuario;
import com.example.petfinderbackend.repository.RolRepository;
import com.example.petfinderbackend.repository.UsuarioRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner iniciarDatos(
            RolRepository rolRepository,
            UsuarioRepository usuarioRepository,
            PasswordEncoder encoder) {

        return args -> {

            Rol admin = rolRepository.findByNombre("ADMIN")
                    .orElseGet(() ->
                            rolRepository.save(new Rol("ADMIN")));

            Rol user = rolRepository.findByNombre("USER")
                    .orElseGet(() ->
                            rolRepository.save(new Rol("USER")));

            if (!usuarioRepository.existsByUsername("admin")) {
                usuarioRepository.save(new Usuario(
                        "Administrador",
                        "admin",
                        encoder.encode("Admin123"),
                        admin
                ));
            }

            if (!usuarioRepository.existsByUsername("usuario")) {
                usuarioRepository.save(new Usuario(
                        "Usuario normal",
                        "usuario",
                        encoder.encode("Usuario123"),
                        user
                ));
            }
        };
    }
}
