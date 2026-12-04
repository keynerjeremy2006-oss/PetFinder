package com.example.petfinderbackend.controller;

import com.example.petfinderbackend.model.Mascota;
import com.example.petfinderbackend.service.MascotaService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping("/mascotas")
public class MascotaController {

    @Autowired
    private MascotaService mascotaService;

    @GetMapping
    public List<Mascota> listar() {
        return mascotaService.listarTodos();
    }

    @GetMapping("/{id}")
    public Mascota buscar(@PathVariable Long id) {
        return mascotaService.buscarPorId(id).orElse(null);
    }

    @PostMapping
    public Mascota guardar(@RequestBody Mascota mascota) {
        return mascotaService.guardar(mascota);
    }

    @PutMapping("/{id}")
    public Mascota actualizar(@PathVariable Long id,
                              @RequestBody Mascota mascota) {

        Mascota existente = mascotaService.buscarPorId(id)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND,
                        "Mascota no encontrada"));

        existente.setNombre(mascota.getNombre());
        existente.setEspecie(mascota.getEspecie());
        existente.setRaza(mascota.getRaza());
        existente.setColor(mascota.getColor());
        existente.setLugar(mascota.getLugar());
        existente.setEstado(mascota.getEstado());
        existente.setDescripcion(mascota.getDescripcion());

        return mascotaService.guardar(existente);
    }
    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id) {
        mascotaService.eliminarPorId(id);
    }
}