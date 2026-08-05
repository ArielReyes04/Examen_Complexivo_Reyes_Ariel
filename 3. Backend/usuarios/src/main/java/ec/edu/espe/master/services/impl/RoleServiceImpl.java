package ec.edu.espe.master.services.impl;

import ec.edu.espe.master.dto.request.RoleRequest;
import ec.edu.espe.master.dto.response.RoleResponse;
import ec.edu.espe.master.entity.Role;
import ec.edu.espe.master.repository.RoleRepository;
import ec.edu.espe.master.services.RoleService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
@RequiredArgsConstructor
public class RoleServiceImpl implements RoleService {

    private final RoleRepository roleRepository;

    @Override
    public List<RoleResponse> getAllRoles() {
        return roleRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public RoleResponse getRoleById(UUID roleId) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not found"));
        return mapToResponse(role);
    }

    @Override
    public RoleResponse createRole(RoleRequest request) {
        validateUniqueName(request.getName(), null);

        Role role = Role.builder()
                .name(request.getName().trim().toUpperCase())
                .description(request.getDescription())
                .active(true)
                .build();

        return mapToResponse(roleRepository.save(role));
    }

    @Override
    public RoleResponse updateRole(UUID roleId, RoleRequest request) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not found"));

        validateUniqueName(request.getName(), roleId);

        role.setName(request.getName().trim().toUpperCase());
        role.setDescription(request.getDescription());

        return mapToResponse(roleRepository.save(role));
    }

    @Override
    public RoleResponse deactivateRole(UUID roleId) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not found"));

        role.setActive(false);
        return mapToResponse(roleRepository.save(role));
    }

    private void validateUniqueName(String name, UUID currentRoleId) {
        String normalizedName = name.trim().toUpperCase();
        Role existingRole = roleRepository.findByNameIgnoreCase(normalizedName).orElse(null);

        if (existingRole != null && (currentRoleId == null || !existingRole.getId().equals(currentRoleId))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Role name already exists");
        }
    }

    private RoleResponse mapToResponse(Role role) {
        return RoleResponse.builder()
                .id(role.getId())
                .name(role.getName())
                .description(role.getDescription())
                .active(role.getActive())
                .createdAt(role.getCreatedAt())
                .updatedAt(role.getUpdatedAt())
                .build();
    }
}