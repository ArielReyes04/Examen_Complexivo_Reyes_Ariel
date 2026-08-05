package ec.edu.espe.master.repository;

import ec.edu.espe.master.entity.UserRole;
import ec.edu.espe.master.entity.UserRoleId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UserRoleRepository extends JpaRepository<UserRole, UUID> {
    boolean existsByRoleIdAndUserId(UUID idRole, UUID idUser);

    // Buscar la asignación activa
    Optional<UserRole> findByUserIdAndRoleIdAndActiveTrue(UUID idUser, UUID idRole);

    // Buscar cualquier asignación (activa o inactiva) para reactivar en vez de crear nueva
    Optional<UserRole> findByUserIdAndRoleId(UUID idUser, UUID idRole);
}