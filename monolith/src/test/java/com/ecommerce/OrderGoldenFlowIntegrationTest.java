package com.ecommerce;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end golden flow: admin creates a product, a customer registers, adds it
 * to the cart, and checks out — verifying stock is decremented atomically.
 */
class OrderGoldenFlowIntegrationTest extends AbstractIntegrationTest {

    private String login(String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of("email", email, "password", password));
        String json = mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json").content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(json).get("accessToken").asText();
    }

    private String register(String email, String password, String name) throws Exception {
        String body = objectMapper.writeValueAsString(
                Map.of("email", email, "password", password, "name", name));
        String json = mockMvc.perform(post("/api/auth/register")
                        .contentType("application/json").content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(json).get("accessToken").asText();
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }

    @Test
    void adminCreatesProduct_customerBuysIt_stockDecrements() throws Exception {
        String adminToken = login("admin@ecommerce.local", "Admin@12345");

        // Admin creates a product with 5 in stock.
        String productBody = objectMapper.writeValueAsString(Map.of(
                "name", "Test Widget",
                "description", "A widget for testing",
                "category", "Gadgets",
                "brand", "Acme",
                "price", 20.00,
                "initialStock", 5));
        String created = mockMvc.perform(post("/api/products")
                        .header("Authorization", bearer(adminToken))
                        .contentType("application/json").content(productBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.availableStock", is(5)))
                .andReturn().getResponse().getContentAsString();
        long productId = objectMapper.readTree(created).get("id").asLong();

        // Customer registers and adds 3 units to the cart.
        String customerToken = register("buyer@example.com", "Passw0rd!", "Buyer");
        String addBody = objectMapper.writeValueAsString(Map.of("productId", productId, "quantity", 3));
        mockMvc.perform(post("/api/cart/items")
                        .header("Authorization", bearer(customerToken))
                        .contentType("application/json").content(addBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems", is(3)))
                .andExpect(jsonPath("$.subtotal", is(60.00)));

        // Checkout -> order PLACED with total 60.
        mockMvc.perform(post("/api/orders/checkout")
                        .header("Authorization", bearer(customerToken)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("PLACED")))
                .andExpect(jsonPath("$.totalAmount", is(60.00)));

        // Stock decremented from 5 to 2.
        String stockJson = mockMvc.perform(get("/api/inventory/" + productId)
                        .header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode stock = objectMapper.readTree(stockJson);
        org.assertj.core.api.Assertions.assertThat(stock.get("quantity").asInt()).isEqualTo(2);

        // Cart is now empty.
        mockMvc.perform(get("/api/cart")
                        .header("Authorization", bearer(customerToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems", is(0)));
    }
}
