describe("Worklist AI transaction", () => {
  it("submits ClariACE without CT preprocessing on two consecutive requests", () => {
    cy.intercept("POST", "**/__worklist_api/transactions").as("submit");
    const ids = [];
    cy.visit("/worklist");
    cy.contains(/^LOCAL-1$/).click();
    for (let attempt = 0; attempt < 2; attempt++) {
      cy.get(".aiRouterButton").click();
      cy.contains(".solutionTitle", "ClariACE").click();
      if (attempt === 0) {
        cy.contains(".solutionTitle", "ClariACE").parent().parent().find("button").click();
        cy.contains("Apply Denoise Processing").parent().find('[role="switch"]').click();
        cy.contains("button", /^Apply$/).click();
      }
      cy.get('input[aria-label="Select series 2.25.20261212.1.1"]').check();
      cy.contains("button", /^Submit$/).click();
      cy.wait("@submit").then(({ request, response }) => {
        expect(response.statusCode).to.equal(201);
        ids.push(response.body.id);
        expect(request.body).to.deep.equal({
          input: [{
            level: "Series",
            study_instance_uid: "2.25.20261212.1",
            series_instance_uid: "2.25.20261212.1.1",
          }],
          data_source_id: "local-worklist",
          process: [{ app_name: "ClariACE" }],
          intermediate_flag: true,
        });
        cy.request("/__worklist_api/transactions").then(({ body }) => {
          const saved = body.find(job => job.id === response.body.id);
          expect(saved.input).to.deep.equal(request.body.input);
          expect(saved.process).to.deep.equal(request.body.process);
          expect(new Set(ids).size).to.equal(attempt + 1);
        });
      });
      cy.contains("New AI Transaction").should("not.exist");
    }
  });

  it("rejects a mismatched study and series without creating a transaction", () => {
    const url = "/__worklist_api/transactions";
    cy.request(url).then(({ body }) => {
      cy.request({
        method: "POST", url, failOnStatusCode: false,
        body: {
          data_source_id: "local-worklist",
          input: [{
            level: "Series",
            study_instance_uid: "2.25.20261212.2",
            series_instance_uid: "2.25.20261212.1.1",
          }],
          process: [{ app_name: "ClariACE" }],
        },
      }).its("status").should("eq", 422);
      cy.request(url).its("body").should("have.length", body.length);
    });
  });
});
