package com.ecommerce.userservice.user;

import com.ecommerce.common.web.GatewayHeaders;
import com.ecommerce.userservice.user.dto.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "User profile lookups")
public class UserController {

    private final AuthService authService;

    @GetMapping("/me")
    @Operation(summary = "Return the currently authenticated user's profile")
    public ResponseEntity<UserResponse> me(@RequestHeader(GatewayHeaders.USER_ID) Long userId) {
        return ResponseEntity.ok(authService.getById(userId));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Return a user's profile by id (internal / service-to-service)")
    public ResponseEntity<UserResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(authService.getById(id));
    }
}
