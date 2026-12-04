package com.example.petfinderbackend.service;

import com.example.petfinderbackend.model.Mascota;
import com.example.petfinderbackend.repository.MascotaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class MascotaService {

    @Autowired
    private MascotaRepository mascotaRepository;


    public List<Mascota> listarTodos() {
        return mascotaRepository.findAll();
    }

    public Optional<Mascota> buscarPorId(Long id) {
        return mascotaRepository.findById(id);
    }

    public Mascota guardar(Mascota mascota) {
        return mascotaRepository.save(mascota);
    }

    public void eliminarPorId(Long id) {
        mascotaRepository.deleteById(id);
    }
}