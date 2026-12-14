describe("Worklist AI transaction", () => {
  it("submits ClariACE without CT preprocessing on two consecutive requests", () => {
    cy.intercept("GET", "**/__worklist_api/users/info", req => {
      req.continue(res => {
        res.body.license_app_list = [{ app_name: "ClariACE" }];
      });
    });
    cy.intercept("POST", "**/__worklist_api/transactions", {
      statusCode: 200, body: {},
    }).as("submit");

    cy.visit("/worklist");
    cy.contains(/^LOCAL-1$/).click();
    for (let attempt = 0; attempt < 2; attempt++) {
      cy.get(".aiRouterButton").click();
      cy.get(".solutionTitle").should("have.length", 1).and("have.text", "ClariACE").click();
      if (attempt === 0) {
        cy.get('img[alt="sliders icon"]').click();
        cy.contains("Apply Denoise Processing").parent().find('[role="switch"]').click();
        cy.contains("button", /^Apply$/).click();
      }
      cy.get('input[aria-label="Select series 2.25.20261212.1.1"]').check();
      cy.contains("button", /^Submit$/).click();
      cy.wait("@submit").its("request.body").should("deep.equal", {
        input: [{
          level: "Series",
          study_instance_uid: "2.25.20261212.1",
          series_instance_uid: "2.25.20261212.1.1",
        }],
        data_source_id: "local-worklist",
        process: [{ app_name: "ClariACE" }],
        intermediate_flag: true,
      });
      cy.contains("New AI Transaction").should("not.exist");
    }
  });
});
