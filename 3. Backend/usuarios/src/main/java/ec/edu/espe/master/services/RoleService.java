package ec.edu.espe.master.services;

import ec.edu.espe.master.dto.request.RoleRequest;
import ec.edu.espe.master.dto.response.RoleResponse;

import java.util.List;
import java.util.UUID;

public interface RoleService {
    List<RoleResponse> getAllRoles();
    RoleResponse getRoleById(UUID roleId);
    RoleResponse createRole(RoleRequest request);
    RoleResponse updateRole(UUID roleId, RoleRequest request);
    RoleResponse deactivateRole(UUID roleId);
}