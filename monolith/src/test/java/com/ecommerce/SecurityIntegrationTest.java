package com.ecommerce;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SecurityIntegrationTest extends AbstractIntegrationTest {

    private String registerCustomer() throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "email", "sec-user@example.com", "password", "Passw0rd!", "name", "Sec User"));
        String json = mockMvc.perform(post("/api/auth/register")
                        .contentType("application/json").content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(json).get("accessToken").asText();
    }

    @Test
    void publicCanBrowseProducts() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk());
    }

    @Test
    void cartRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/cart"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void customerCannotCreateProducts() throws Exception {
        String token = registerCustomer();
        String productBody = objectMapper.writeValueAsString(Map.of(
                "name", "Nope", "category", "X", "brand", "Y", "price", 1.00, "initialStock", 1));

        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json").content(productBody))
                .andExpect(status().isForbidden());
    }

    @Test
    void loginWithBadPasswordReturns401() throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "email", "admin@ecommerce.local", "password", "wrong-password"));
        mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json").content(body))
                .andExpect(status().isUnauthorized());
    }
}
