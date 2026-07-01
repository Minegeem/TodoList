import { TestBed } from '@angular/core/testing';

import { Bdd } from './bdd';

describe('Bdd', () => {
  let service: Bdd;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Bdd);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
